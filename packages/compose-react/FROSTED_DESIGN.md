# Adopting the frosted design (Blocks One look)

How a Blocks application (Blocks Release, Studio, Agents, Utilities, …) takes on the **frosted**
look that Blocks One and Blocks OS use: dotted paper behind every page, clear glass cards and
tables, solid white fields, frosted dialogs and menus, underline tabs, skeleton loading, page
headers named from the sidebar.

Blocks OS is the reference implementation: its `client/DESIGN.md` documents every pattern with
the file that implements it. This guide is the part every app needs, in the order to do it.

Nothing changes until you opt in. genesis-os components carry marker classes (`modal-glass`,
`frost-pop`, `frost-field`, …) that do nothing without the stylesheet below.

---

## 1. Upgrade and import the stylesheet

Upgrade `@seliseblocks/genesis-os` to the version that ships `frosted.css`, then import it once,
**after** Tailwind and your tokens, in your global stylesheet:

```css
@import "tailwindcss";
/* … your tokens (:root / .dark) … */
@import "@seliseblocks/genesis-os/frosted.css";
```

It is plain CSS (works with Tailwind 3, 4 or none), unlayered so it wins over utilities, and it
reads your existing tokens (`--card`, `--border`, `--primary`, `--popover`, `--foreground`,
`--muted-foreground` as `H S% L%` triplets). Dark mode follows the `.dark` class.

What you get immediately, everywhere genesis components are used:

| Surface                                                                               | Look                                                                     |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `Dialog`, `AlertDialog`, `Drawer`, `Sheet`                                            | Frosted panel; dialogs dim and blur the page, **sheets only dim**        |
| `DropdownMenu`, `Select`, `Popover`, `HoverCard`, `ContextMenu`, `Menubar`, `Tooltip` | Frosted pop-over glass                                                   |
| `Tabs`                                                                                | Underline tabs, the active tab in primary                                |
| Scrollbars                                                                            | One thin bar everywhere (4px rounded thumb, no track)                    |
| Fields, outline buttons, option cards, skeletons inside a modal                       | White fields, glass outline buttons, white option cards, glass skeletons |

Also in this release, independent of the stylesheet:

- `Tooltip` renders through a portal (cards and scroll containers no longer crop it) and carries
  its own provider (no "`Tooltip` must be used within `TooltipProvider`" crash).
- `LanguageSelector` has a `variant="sidebar"` (see §6).
- Inside Blocks OS the app switcher no longer lists Data, Logic, Localization and Monitor (they
  are part of OS).

## 2. Put every page in a frame

The page frame turns your cards and tables into glass over dotted paper. Put these classes on
the element that scrolls your page content (the one inside your shell's main area):

```tsx
<main className="frost-backdrop frost-scope min-h-full px-5 pb-8 pt-5 sm:px-8 lg:pb-10 lg:pt-6">
  <Outlet />
</main>
```

- `frost-backdrop`: the dotted paper. Put it on the scroll container so it stays put behind
  the content.
- `frost-scope`: inside it, genesis `Card`s (`[data-card]`) and tables become glass; fields,
  outline buttons, option cards and skeletons get their frosted look.
- Padding: 20px on phones, 32px from `sm`. Every page uses the same frame, never a bare
  `<main className="p-6">`.

Your **own** card components need one of:

- render genesis's `Card` (it carries `data-card`), or
- add `data-card=""` to your card's root, or
- use the `frost-card` class for a glass surface outside a scope.

Your **own** fields and outline buttons: add `frost-field` to inputs, textareas and select
triggers, and `frost-outline` to outline buttons, or render the genesis ones.

## 3. Name every page: title and one-line description

Every routed page starts with a header: a 24px semibold title and one muted line, taken from the
page's sidebar entry so the page and the navigation use the same words.

```tsx
<header className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
  <div className="min-w-0 space-y-1">
    <h1 className="flex items-center gap-2 text-xl font-semibold tracking-tight sm:text-2xl">
      {entry.name} {chip /* optional: an endpoint, an environment */}
    </h1>
    <p className="text-sm text-muted-foreground">{entry.desc}</p>
  </div>
  <div className="flex flex-wrap items-center gap-2">{actions}</div>
</header>
```

Find the entry with the deepest sidebar path the current route starts with (a list entry keeps
naming its detail pages). Give every sidebar entry a `desc`. Blocks OS's `RoutePageHeader`
(`components/route-page-header/route-page-header.tsx`) is a complete implementation to copy.

## 4. Tables

**A table with a search** uses one glass card:

- the card's own 20px padding holds everything;
- toolbar (search → filters → primary action) at the top, 20px above the table;
- the table's first and last cells drop their side padding so text lines up under the search;
- pagination right-aligned in a footer below a divider.

**Rows and headers:**

- continuous rows (`border-b border-border/50`, `hover:bg-primary/5`), never separate rounded
  row cards with gaps;
- header row transparent with only a bottom border, 40px high; inside `frost-scope` the labels
  become 11px uppercase primary automatically. Grid-row tables: mark the header row
  `data-grid-header` and style it the same;
- sticky headers (`thead.sticky`) get a frosted fill automatically;
- row actions: ghost icon buttons `h-8 w-8 rounded-sm` with an `aria-label`.

## 5. Fields, option cards, buttons

- **Fields are solid white** (the card colour in dark). Don't make a field translucent.
- **Composite search boxes** (icon + input in one bordered wrapper): the wrapper is the field
  (`rounded-sm border bg-background`) and the input inside is `bg-transparent`. Never `bg-card`
  on the wrapper.
- **Option cards**: a bordered card whose **direct child** is a radio, switch or checkbox becomes
  solid white, with a primary tint when the radio is chosen. Keep the control a direct child.
- **Outline buttons** are translucent glass on the frame and in modals. One filled primary action
  per decision area.

## 6. Navigation and selection

- **Selected item** (lists, sidebars, explorers): `bg-primary/10 text-primary rounded-sm`, with
  `aria-current`. **No left-bar accent.**
- **Filter badges** (All / Entity / Child): rounded pills, `h-[25px] rounded-full border px-2.5
text-[11px]`; active `border-primary/30 bg-primary/10 font-semibold text-primary`.
- **Section headings**: `text-[13px] font-bold uppercase tracking-[0.06em]`, the description
  inline after it, and a count chip in a primary tint
  (`rounded-[5px] bg-primary/15 px-1.5 text-[10px] font-semibold text-primary`).
- **Sidebar language switcher**: `<LanguageSelector variant="sidebar" />` in the sidebar footer:
  a framed row (icon, language name, chevron) opening upward into a list with each language's
  code.
- **One line between regions**, not one per band: before adding a border, check the neighbour
  doesn't already draw one.

## 7. Loading: skeletons, not spinners

Loading content shows a skeleton in the content's shape (list rows, form fields, a detail page,
code lines, chart bars, a canvas). genesis `Skeleton` carries `data-skeleton`, so inside a frame
or modal it takes the breathing glass tint. A spinner stays only for an **action in progress**
(a button, a request being sent, a long-running job) where nothing is about to appear in place.
Blocks OS's `ContentSkeleton` is a ready set of shapes to copy.

## 8. Empty states

Glass on their own, see-through inside a card, table or modal, with the icon in a primary tint
(`bg-primary/10 text-primary`). A grey tile (`bg-muted`) vanishes on glass.

## Command palette

The ⌘K palette engine ships in this package (`CommandPalette` and its helpers from
`@seliseblocks/genesis-os/components`) with its own frosted styles; it needs nothing from
`frosted.css`. Its rules are in [COMMAND_PALETTE.md](./COMMAND_PALETTE.md); your app keeps a short
guide next to its wrapper with only its registry, flows and actions.

## Shell, console and project pages

The Blocks One sidebar and top bar (`AppShell`), the console page and the project pages frame
(`ProjectOverviewLayout`) also ship here. How to wire them, the menu model and the tokens they
add are in [APP_SHELL.md](./APP_SHELL.md).

## 9. Gotchas

- **Tailwind 4 colour aliases** resolve at `:root`. If you override `--border` or
  `--muted-foreground` inside a scope in your own CSS, re-declare the matching `--color-*` alias
  there too, or Tailwind utilities keep the old colour.
- **`scrollbar-width`**: don't set it on elements (except `none` to hide a bar). In Chromium it
  switches off the thin custom scrollbar.
- **Tests**: a tooltip's text is only in the DOM while open. Tests that assert it without hovering
  should mock your tooltip module (pass-through components).
- **Radii**: 8px (`rounded-sm`) for cards, fields, buttons, rows. Don't reach for `rounded-lg` /
  `rounded-xl` out of habit.

## Adoption checklist (per app)

1. Upgrade genesis-os; `@import "@seliseblocks/genesis-os/frosted.css"` after your tokens.
2. Frame: `frost-backdrop frost-scope` + page padding on the content scroll container.
3. Own cards → `data-card` (or genesis `Card`); own fields → `frost-field`; own outline buttons →
   `frost-outline`.
4. Page header on every route, from the sidebar entry (add `desc` to every entry).
5. Tables: one card with the toolbar inside, continuous rows, transparent header.
6. Selection, filter pills, section headings, sidebar language switcher.
7. Skeletons for loading content; spinners only for actions.
8. Check light and dark, phone width, reduced transparency, keyboard focus.

## Shared deployment history

`DeploymentHistory` is exported from the package root and `/components`.
Pass `items` with ids, event titles, status badges, formatted start times, live duration nodes,
scan actions, and navigation callbacks. The package owns the glass card and responsive rows;
the host owns API calls, sorting, live timers, and pagination state.
Use `title`, `description`, and `count` for the heading, and `footer` / `footerActions` for one
count-and-pagination footer. `embedded` renders the latest-build rows transparently inside
another card, without a second card surface or column heading.

The sidebar language menu is the solid bordered Blocks One variant (`sidebar-language-menu`),
which opens upward. Other floating menus remain frosted. Shared CSS-variable utilities use
explicit `var()` values, so the same build works in Tailwind 3 and Tailwind 4 hosts without
host-specific sidebar width or popup-origin patches.

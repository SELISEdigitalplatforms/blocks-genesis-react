# The Blocks One shell, console and project pages

How a Blocks application gets the same sidebar, top bar, console (`/app/console`) and project
pages (`/app/project/:tenantGroupId/*`) as Blocks One. Blocks One is the reference; everything
here is shipped by genesis-os, so an app wires it up rather than copying it.

Read [FROSTED_DESIGN.md](./FROSTED_DESIGN.md) first. These screens assume its stylesheet and
tokens: the console and project pages sit in a `frost-backdrop frost-scope` frame, and their
cards are glass. The ⌘K palette the sidebar opens is covered by
[COMMAND_PALETTE.md](./COMMAND_PALETTE.md).

---

## 1. What ships, and what your app owns

| Piece         | From genesis-os                                                                                   | Your app                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Shell         | `AppShell` (`/layouts`): sidebar + top bar with menus, top bar only without                       | The routes, the menus, the palette                                             |
| Sidebar       | `AppSidebar` and its parts (brand, search button, workspace, nav, pinned, footer)                 | `desc` on every menu entry; an optional preferences adapter                    |
| Top bar       | `AppTopbar`, `TopbarBreadcrumbs`, `BreadcrumbTrailProvider`, `useSetBreadcrumbTrail`              | Extra crumbs from detail pages                                                 |
| Console       | `ConsolePage` (`/pages`), `GreetingLine`, `useWorkspaceCityPreference`, `Folder3D`, `ProjectCity` | The route that passes the URL filter and opens the palette                     |
| Project frame | `ProjectOverviewLayout` (`/layouts`), `projectLandingPath`                                        | The access guards and the pages (environments, people, repositories, settings) |
| Page chrome   | `PageHeader`, `SectionHeading`, `PageSkeleton` (`/components`)                                    | Titles and descriptions through your translations                              |

The old `ConsoleLayout`, `DashboardLayout` and `SidebarMenuDesktop` still ship. Move off them per
route; nothing breaks if you don't.

## 2. Wire the routes

```tsx
import { AppShell, ProjectOverviewLayout } from "@seliseblocks/genesis-os/layouts";
import { ConsolePage, GreetingLine } from "@seliseblocks/genesis-os/pages";
import { useWorkspaceCityPreference } from "@seliseblocks/genesis-os/hooks";

// /app/console: top bar only, no sidebar
function ConsoleRoute() {
  const [params, setParams] = useSearchParams();
  const { visible, setVisible } = useWorkspaceCityPreference();
  const palette = useCommandPalette(); // your wrapper around genesis CommandPalette
  const setFilter = (env?: string) =>
    setParams((p) => (env ? p.set("environment", env) : p.delete("environment"), p));

  return (
    <AppShell onOpenCommands={() => palette.setOpen(true)}>
      <div className="frost-backdrop frost-scope flex min-h-full flex-col">
        <ConsolePage
          greeting={<GreetingLine />}
          canCreateProject
          environmentFilter={params.get("environment") ?? undefined}
          onEnvironmentFilterChange={setFilter}
          onClearEnvironmentFilter={() => setFilter(undefined)}
          showCity={visible}
          onHideCity={() => setVisible(false)}
          onOpenCommands={() => palette.setOpen(true)}
        />
      </div>
    </AppShell>
  );
}

// /app/project/:tenantGroupId/*: sidebar with the Project group only
<Route path="project/:tenantGroupId" element={<ProjectRoute />}>
  <Route index element={<Navigate to="environments" replace />} />
  <Route path="environments" element={<EnvironmentsPage />} />
  <Route path="people" element={<PeoplePage />} />
  <Route path="repositories" element={<RepositoriesPage />} />
  <Route path="settings" element={<SettingsPage />} />
</Route>

// /app/:itemId/*: the full sidebar
<AppShell navigationMenus={menus} onOpenCommands={openPalette}>
  <Outlet />
</AppShell>
```

`ProjectRoute` is yours. It runs the access guards (below), then renders
`<ProjectOverviewLayout navigationMenus={menus} tenantGroupId={id}><Outlet /></ProjectOverviewLayout>`.

Other `AppShell` props: `topbarActions` (controls before the bell), `navScope`
(`"auto" | "project" | "dashboard"`, default from the URL), `tenantGroupId` and
`onEnterEnvironment` (how the workspace switcher enters an environment; the default sets the
project store and goes to `/app/{itemId}/dashboard`, pass your own for impersonation).

The shell never mounts the palette and never binds ⌘K. Your palette provider does both; the
sidebar's search button and the console's search field call `onOpenCommands`.

## 3. The menu model

One flat `Menu[]` describes the whole sidebar. Separators shape it:

```ts
const menus: Menu[] = [
  { type: "menu", id: "overview-project", name: "Overview", path: "/app/dashboard", icon: Home, desc: "…" },

  // A separator with a label opens a collapsible group that runs to the next separator.
  { type: "separator", id: "separator-overview", label: "Project", icon: Package },
  { type: "menu", id: "environments", name: "Environments", path: "/app/project/environments", icon: Package, desc: "…" },
  { type: "menu", id: "people", name: "People", path: "/app/project/people", icon: Users, desc: "…" },
  { type: "menu", id: "repositories", name: "Repositories", path: "/app/project/repositories", icon: BookMinus, desc: "…" },
  { type: "menu", id: "settings", name: "Project Settings", path: "/app/project/settings", icon: Settings, desc: "…" },

  // A separator with `app` starts one app's block, shown under that heading.
  { type: "separator", id: "separator-release", app: "Release" },
  { type: "menu", id: "release-pipelines", name: "Pipelines", path: "/app/pipelines", icon: Workflow, desc: "…" },
  // A menu with children becomes its own group, titled with its own name.
];
```

- `desc` is required in practice. It is the page header's description and the palette row's
  detail, so the page, the sidebar and the palette use the same words.
- `paletteName` names a page in the palette when `name` only reads right under its heading
  ("Settings" inside an app).
- `badge: "alpha" | "beta" | "new"` adds a small pill after the name.
- `useNavSections(menus)` filters and groups the list. On `/app/project*` it keeps only
  `environments`, `people`, `repositories` and `settings`; everywhere else it drops them.
  Disabled entries and ids in the `BLOCKS_BLOCKED_MENU` env list are removed.
- Paths are written unscoped (`/app/dashboard`). Rewrite them to `/app/{itemId}/…` or
  `/app/project/{tenantGroupId}/…` in your route before passing them in.

## 4. Sidebar anatomy

256px wide, `border-r border-border/70`, `bg-sidebar`. No desktop collapse (no rail, no ⌘B).
Below 768px it becomes a 280px sheet from the left, opened from the top bar; following a link
closes it.

| Region                                   | What it is                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Header** (`px-4 pt-4 pb-3`, 16px gap)  | Your logo at 72px wide, linking to `/app/console`. Under it the **Search or jump to…** button: `h-9 rounded-sm bg-card shadow-surface-ring`, 13px muted text, key caps (`⌘ K` / `Ctrl K`) on the right. It is a button, not an input.                                                                                                                                                                                                    |
| **Workspace**                            | Eyebrow "Current Workspace" (10px, uppercase, `tracking-[0.1em]`, primary). A `FolderOpen` icon and the project name (13px semibold) with a `ChevronsUpDown`. On `/app/:itemId` an environment tag sits under the name, coloured with `environmentFill`. The switcher is a 320px popover: find field, projects grouped, environments indented under each, "Browse all projects" in the footer. On project routes it lists projects only. |
| **Nav**                                  | Rows `h-8 rounded-sm px-2.5 text-[13px]`, 16px icons in muted. Hover `bg-surface-warm`. Active: `bg-primary/10 text-primary font-medium`, matched by path prefix. Groups open as an accordion: only the group holding the current page is open, and a manual toggle lasts until the next navigation.                                                                                                                                     |
| **Pinned**                               | Appears once a page is pinned. Heading 10px uppercase primary with a count pill. Pins follow the user across projects.                                                                                                                                                                                                                                                                                                                   |
| **App blocks**                           | One block per app, under an 11px uppercase heading that folds the block. Blocks reorder by drag (a grip in the 16px gutter, or the keyboard: Space lifts, arrows move). The first heading carries **Reset order**.                                                                                                                                                                                                                       |
| **Footer** (`border-t border-border/70`) | Row 1: "Appearance" (segmented `ThemeSwitcher`) and "Language" (`LanguageSelector variant="sidebar"`). Row 2, above a light divider: the user menu (32px avatar, name 13px, email 11px, `ChevronsUpDown`).                                                                                                                                                                                                                               |

The nav area fades 10px at the top and 16px at the bottom (a mask, not a shadow), so rows slide
under the header and footer.

### Pins and order: where they persist

`useSidebarLayoutStore` keeps `favorites`, `appOrder`, `collapsedApps` and `pinnedCollapsed` in
localStorage under `console-sidebar-layout`, tagged with the user's `sub`. Folding stays in the
browser. To sync pins and order across devices, pass a `preferences` adapter to `AppShell`:

```ts
const preferences: SidebarPreferencesAdapter = {
  load: () => api.get("UserPreference/Get?key=sidebar-layout").then(parseOrNull),
  save: (value) => api.post("UserPreference/Save", { key: "sidebar-layout", value: JSON.stringify(value) }),
};
```

The server copy wins on load. If the server has nothing, the local copy is uploaded, but only if
it belongs to this user. A copy left by another user is wiped. Saves are debounced by 500ms and
flushed on unmount. A failure leaves the local copy in charge. Without an adapter, layout stays
local.

## 5. Top bar

64px (`h-16 px-5 md:px-8`), `bg-surface-app`, bottom border. Left: the mobile sidebar trigger
(36px ghost, `PanelLeft`, hidden from `md`) and the breadcrumbs. Right: `Notification`,
`AppSwitcher` and, on the console only, the user menu.

**Breadcrumbs** come from the nav model, not the URL: Home / _group label_ / _page name_. On the
console the first crumb is the logo at 24px. 13px muted text with `/` separators, the last crumb
`font-medium text-high-emphasis` with `aria-current="page"`. Middle crumbs hide below `sm`. A
detail page adds its own crumb:

```ts
useSetBreadcrumbTrail([{ label: user.name }]);
```

With menus, the top bar stays put and the content area scrolls under it. On the console the
window scrolls and the top bar goes with it.

## 6. Console page

Inside the frame, centred: `max-w-[1280px] px-5 py-8 sm:px-8 lg:py-10`, sections 40px apart.

1. **Heading.** The greeting (13px muted) above an h1 **Your projects** (24px semibold). Under
   it a summary line: Total projects, Environments, Domains, Production, Shared (label muted
   13px, value 14px medium, tabular).
2. **City** (only when `showCity`): the workspace as an isometric district, one tower per
   project and one floor per environment. Users toggle it from the palette (⌘⇧L) or its own
   close button; `useWorkspaceCityPreference` keeps the choice (`console-workspace-city`).
3. **Toolbar.** With `onOpenCommands`, a search field that only opens the palette (`data-frost="field"`, `h-9`,
   416px from `sm`, 512px from `lg`, with a ⌘K cap), an active-filter chip when
   `environmentFilter` is set, **Create project** (`h-9`, icon only below `sm`; disabled at 10
   owned projects with a tooltip saying why), and a grid / list toggle (remembered as
   `console:projectsViewMode`). Sorting is fixed to last updated. Without `onOpenCommands` the field is a real name search
   instead, so the page still works in an app with no palette.
4. **Projects.**
   - Grid: 1 / 2 / 3 columns (`md`, `xl`), 16px gaps, cards fade in with a short stagger
     (skipped under reduced motion).
   - Card: `Folder3D` icon, title (16px semibold, 2 lines), description (12px muted, 2 lines),
     a primary ghost **settings** button that opens the project pages. Below: "Environments"
     label with a count, the first environment tag plus `+N`, the access badge (Shared in a
     primary tint, Private muted). Footer over a light divider: repositories on the left, last
     updated on the right.
   - Environment tags are filled with `environmentFill(env)`. Every environment shares hue 218,
     lighter for dev and darker for prod, the same in both themes. Clicking a tag enters that
     environment.
   - List: a table of row cards (`data-layout="row-cards"`), one outlined card per row; cards
     again below 768px.
   - Loading: 6 card skeletons (grid) or 5 row skeletons (list). Background refetches don't
     flash skeletons.
   - No projects: the first-run welcome panel (`ConsoleCreateProject`), and the page drops its
     top padding.
   - A filter with no match: a dashed panel with **Clear filter**.
5. **Resources.** A section heading (13px bold uppercase) with its description inline, then 3
   cards linking to the docs, the CLI and the skills. Each card has a media area, an eyebrow,
   a title and a CTA bar that fills primary on hover.

## 7. Project pages

`ProjectOverviewLayout` gives the frame: the shell with the sidebar narrowed to one open group,
**Project** (Environments, People, Repositories, Project Settings), a workspace block showing
the project without an environment tag, and `frost-backdrop frost-scope` behind the content.
Breadcrumbs read Home / Project / _page_. There is no max width; each page brings its own
`<main className="p-6">`.

**Guards stay in your route**, because they call your APIs:

- no `tenantGroupId`, an error, an empty result or no access → `/app/console`;
- while the project and the caller's grants load: the layout with an empty sidebar and
  `<PageSkeleton label={t("…LOADING_PROJECT")} />`;
- a non-owner on a page they aren't granted → `projectLandingPath(group, grants)`, the first
  granted page in the order environments, people, repositories, settings;
- sync the URL into the project store (`setTenantGroup`, `setSelectedProject`); the pages read
  the store.

**Every page** starts with `PageHeader`: title 20px (24px from `sm`) semibold, one muted line,
optional `titleSuffix` (a count badge) and actions on the right. Sections inside use
`SectionHeading`. Blocks One's pages, for reference:

| Page             | Header                                                                                           | Body                                                                             |
| ---------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Environments     | "Environments", a "{n} of 8 used" badge, Start Migration (outline) and New Environment (primary) | Grid of environment cards, 1 / 2 / 3 columns                                     |
| People           | "People", "{n} members · {m} invitations pending", search + filter toolbar, Invite               | One card holding the table (header labels 11px uppercase primary) and pagination |
| Repositories     | "Repositories", one line, search + Add repository                                                | Empty state, or one card holding the table                                       |
| Project Settings | "Project Settings", one line                                                                     | General Information in a card of fields, then the environments table             |

## 8. Tokens the shell needs

On top of the shadcn set and the frosted tokens in `FROSTED_DESIGN.md`, define these (light /
dark, as `H S% L%`):

| Token                  | Light       | Dark        | Used for                         |
| ---------------------- | ----------- | ----------- | -------------------------------- |
| `--surface-app`        | 214 38% 97% | 218 42% 9%  | Shell background, top bar        |
| `--surface-warm`       | 213 32% 95% | 215 32% 18% | Row hover, key caps, count chips |
| `--high-emphasis`      | 219 34% 17% | 210 40% 96% | Titles, active crumb, names      |
| `--medium-emphasis`    | 216 25% 30% | 213 24% 85% | Nav rows                         |
| `--low-emphasis`       | 215 16% 58% | 215 15% 57% | Breadcrumb separators            |
| `--lavender-soft`      | 267 30% 93% | 267 25% 22% | Nav badges                       |
| `--sidebar-background` | 214 45% 98% | 217 37% 12% | Sidebar                          |
| `--sidebar-foreground` | 216 25% 30% | 214 20% 78% | Sidebar text                     |
| `--sidebar-border`     | 214 28% 90% | 214 27% 24% | Sidebar border                   |

The components write these as arbitrary values (`bg-[hsl(var(--surface-warm,var(--muted)))]`,
`shadow-[0_0_0_1px_hsl(var(--border))]`), so you only need the CSS variables, not Tailwind
utilities. `--surface-warm` and `--lavender-soft` fall back to `--muted` when missing.

Two shadows: `surface-ring` = `0 0 0 1px hsl(var(--border))` (cards, fields, the search
button) and `raised` = `0 4px 20px hsl(var(--shadow-ink) / 0.08), 0 0 0 1px hsl(var(--border))`
(card hover, popovers, a dragged block).

**Radius.** Blocks One uses an 8 / 12 / 16 scale: `rounded-sm` 8px for cards, fields, buttons
and rows; `rounded-md` 12px; `rounded-lg` 16px. If your app keeps stock Tailwind radii, set
`--radius` so `rounded-sm` comes out at 8px, or rows and cards will look tighter than Blocks
One's.

## 9. Text

Every label above ships translated in genesis-os (`genesis.shared` for the shell,
`genesis.console` for the console). Your menu names and descriptions, page titles and the
project pages' copy are yours: put them through your own translation keys, never literals.

## Adoption checklist

1. Frosted stylesheet and tokens in place ([FROSTED_DESIGN.md](./FROSTED_DESIGN.md)), plus the
   shell tokens in §8.
2. One `Menu[]` with separators (`label` for groups, `app` for blocks) and a `desc` on every
   entry.
3. `/app/console` → `AppShell` (no menus) + frame + `ConsolePage`, with the filter in the URL
   and the city preference.
4. `/app/:itemId/*` → `AppShell navigationMenus`.
5. `/app/project/:tenantGroupId/*` → your guards + `ProjectOverviewLayout` + one `PageHeader`
   per page.
6. Palette provider with ⌘K, wired to `onOpenCommands` ([COMMAND_PALETTE.md](./COMMAND_PALETTE.md)).
7. Optional: a `preferences` adapter so pins and order follow the user.
8. Check: phone width (sidebar sheet, icon-only Create), dark mode, keyboard (search button,
   accordion, drag handles), reduced motion.

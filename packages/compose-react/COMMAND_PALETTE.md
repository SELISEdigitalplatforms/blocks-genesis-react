# Command palette — engine guide

The one guide to the ⌘K palette **engine** shipped by `@seliseblocks/genesis-os`
(`src/components/common/command-palette/`, exported from `@seliseblocks/genesis-os/components`):
its model and its rules. It holds nothing about any particular app. Each host app keeps a short
guide next to its own wiring listing only what is specific to it (its registry, flows, forms,
host actions, tests), so the two never repeat each other:

| App                            | Its palette guide                                                         |
| ------------------------------ | ------------------------------------------------------------------------- |
| Blocks console (Blocks One)    | `client/app/components/layout/command-palette/AGENTS.md`                  |
| Blocks OS                      | `client/app/components/layout/command-palette/AGENTS.md` (in `blocks-os`) |
| A new app (Release, Studio, …) | Add one next to your wrapper: files, registry, flows, actions, tests      |

Read this first, then your app's guide. A rule belongs here when it holds for every host; a file
path, an entity list or an example tied to one app belongs in that app's guide.

## Where things live

The palette is split along the package boundary. The engine never imports app code: it is
presentational, and the **host** passes in everything app-specific.

| Engine (`src/components/common/command-palette/`)                                                                                            | Host (each app)                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `command-palette.tsx`: `CommandPalette` (dialog, row building, grouping, ranked search, recents, the pick / form / confirm views, shortcuts) | A wrapper that resolves the app's registry, fetches projects while open, reads the current selection, adds host actions, renders `CommandPalette` |
| `types.ts`: `CommandDef` (navigate / pick / form), `ResolvedCommand`, `CommandLayer`, `ShortcutChord`, picker / confirm / form props         | The registry: one `CommandDef[]`                                                                                                                  |
| `layer-home.ts`: `CommandScope`, `layerHomePath`                                                                                             | A hook resolving the registry for the current layer and permissions                                                                               |
| `use-command-layer.ts`, `use-command-frecency.ts`, `rank.ts`, `shortcuts.ts`                                                                 | Pickers and confirms for `pick` commands; adapters for `form` commands                                                                            |
| `flow-shell.tsx`: `PickerRow`, `PickerLoading`, `PickerEmpty`, `ConfirmStep`, the shared row styles                                          | A provider owning the open state and ⌘K                                                                                                           |
| `palette-styles.tsx` (the palette's own CSS, injected), `palette-backdrop.tsx`, `selection-highlight.tsx`, `typewriter-placeholder.tsx`      | The integration test, driving the wrapper                                                                                                         |
| `shared-commands.ts`: `SHARED_COMMANDS`, rows every host offers (Go to …, theme)                                                             |                                                                                                                                                   |

`CommandPalette` props: `layer`, `commands` (`{ all, elsewhere, scope }`), `sections`
(structural `PaletteNavSection[]`, the host's sidebar), `projectGroups`,
`currentGroupEnvironments`, `selectedTenantGroup`, `selectedProject`, `onEnterEnvironment`,
`actions` (`PaletteAction[]`) and `typewriterHints`. Everything is imported from
`@seliseblocks/genesis-os/components`. Its visible text comes from the `genesis.shared`
(`COMMAND_PALETTE.*`) and `common` namespaces.

## What it is

A ⌘K command palette (on [cmdk](https://cmdk.paco.me/)) doing three jobs from one list:

1. **Run an action**: navigate, open a form inline, or drive a destructive flow through a target
   picker and a confirm step.
2. **Mirror the sidebar**: every sidebar page is a row (`View <Page>`), so the palette is a
   complete map of the app.
3. **Switch context**: jump to another project or environment without leaving the keyboard.

Every row, from the registry or from the sidebar, is flattened into one `Row[]` before anything
is grouped or ranked, so the grouped view and the ranked search offer exactly the same rows.

## Layers and scope

Blocks apps have the same three id-scoped route subtrees, and the palette organizes itself around
them (`CommandLayer` in `types.ts`):

| Layer       | Route                           | What's in hand                       |
| ----------- | ------------------------------- | ------------------------------------ |
| `console`   | `/app/console`, `/app/profile`  | Nothing selected; org-level token    |
| `project`   | `/app/project/:tenantGroupId/*` | A project group; org-level token     |
| `dashboard` | `/app/:itemId/*`                | One environment; impersonated tenant |

A command declares its `layer` and what it `needs` (`"none" | "project" | "environment"`) before
its path or mutation can be built. The host resolves the registry against the layer the URL says
you're in (`useCommandLayer`, driven by `layerForPath`). Get `layer` or `needs` wrong and a
command never appears, or appears with the wrong token and fails: `needs: "environment"` on a
`project` command is a bug, since the project layer has no impersonated tenant yet.

Two escape hatches:

- **`crossLayerOnly: true`**: offered only from _outside_ its layer (the "Go to …" jumps). Inside
  a layer the sidebar already covers it.
- **`elsewhere`**: another layer's commands are not listed, but a search match surfaces as a
  suggestion ("Go to Project Overview to run this") instead of hiding it or running it against the
  wrong token. `layerHomePath` says which layers can be reached this way (not the dashboard: it is
  entered by impersonating a tenant, not by a URL).

An app with a different shape keeps the pattern: one small enum for "where the user is", one
function reading it from the route, every command tagged with where it belongs and what it needs.

## The registry

A host exports one `CommandDef[]`, grouped in the file by the **entity** each command acts on
(People, Environments, Roles, …), not by layer or kind, with a `// ── Entity ──` banner per block.

A `CommandDef` is one of three shapes:

- **`kind: "navigate"`**: `path: (id) => string`. A plain page visit also sets `view: true`.
- **`kind: "pick"`**: pick a target, then confirm. Names two _components_, `Picker` and `Confirm`
  (each owns its React Query hooks, which a registry object can't call).
- **`kind: "form"`**: opens an inline form as a step inside the palette.

All share `CommandBase`: `id`, `layer`, `group` (the entity, the row's heading), `name`, `desc`,
`icon`, `keywords`, `needs`, optional `grant` (`[menuId, action]`), `ownerOnly`, `shortcut`,
`destructive`, `crossLayerOnly`.

## Naming and grouping

Enforced where rows are built, never in the registry:

1. **A plain page visit is `View <Entity>`.** A `navigate` with `view: true` gets it
   automatically. If "View X" reads badly, rename the entity rather than hardcode around the rule
   (`Environments` is the one built-in exception).
2. **Rows sharing an entity join one group, page first.** If a sidebar page's name (or its
   `paletteName`) matches a command's `group`, they share a heading: the page row, then the
   commands in registry order. A page nothing else acts on stays under its sidebar section's
   heading.

**Duplicates merge:** a `view: true` command on the same path as a sidebar entry folds into the
sidebar's row (which keeps its position and visibility filtering) and lends it its
`desc` / `keywords` / frecency id. You don't delete anything from the sidebar config.

**`paletteName`** (on a menu item) is for a page whose sidebar name only reads right under its
sidebar heading ("Settings" under "Identity & Access" → `paletteName: "IAM Settings"`).

## The arrow rule

A row gets a trailing arrow (`opensStep`) exactly when choosing it swaps the palette's body for
another screen _inside_ the palette: a target picker or an inline form.

```ts
opensStep: command.def.kind === "pick" || command.def.kind === "form",
```

Not a plain navigate, not a `View …` row, not a project or environment switch: those complete in
one click. "Arrow = no shortcut" and "arrow = leaves the palette" were both tried and put an
arrow on nearly every row; only "opens another step you still act in" keeps it a minority, which
is what makes it mean something. Before adding an arrow to an "important" row, ask whether it
reveals another list inside the palette. If not, no arrow.

## Rows that aren't registry commands

- **Built into the engine**: "Filter by Environment" (console layer; opens its own step) and the
  project / environment rows built from `projectGroups`.
- **Host actions** (`actions: PaletteAction[]`): rows that run a host function. `id`, `group`,
  `name`, optional `desc` / `icon` / `keywords`, optional `shortcut` (bound globally like a
  registry shortcut) and `run({ layer, navigate })`. The engine records the run in recents and
  closes the palette first. Use one only when the row needs live state a static `CommandDef`
  can't express; anything that goes to a page belongs in the registry.

## The pick flow: Picker + Confirm

A `pick` command's `Picker` receives `{ scopeId, onPick, renderEmpty, renderLoading }` and renders
`PickerRow`s (each a `CommandItem` reusing the palette's search box). `onPick(target)` moves to the
confirm view, where the command's `Confirm` receives `{ scopeId, target, onDone, onCancel }` and
owns its mutation.

`ConfirmStep` is rendered **outside the `Command` tree on purpose**: cmdk owns Enter and the arrow
keys, and a destructive confirm that could fire on the same Enter that picked the target would be
one keystroke deep. Outside the tree, Enter belongs to the focused button (Cancel has
`autoFocus`).

Rows share one style: use `ROW_CLASS`, `ROW_ICON_CLASS`, `ROW_ARROW_CLASS`, `KBD_CLASS` from
`flow-shell.tsx`, never a hand-styled `CommandItem`. Rows have no selected fill of their own:
`SelectionHighlight` glides one primary tint to whichever row cmdk marks `data-selected`. A new
list needs a `relative` `CommandList` with `<SelectionHighlight />` as its first child.

Motion stays quiet: hairlines draw in once, specks drift behind the checker above the search, the
scope dot breathes, the empty search types example queries (`typewriter-placeholder.tsx`; each
hint in `typewriterHints` must match a real row in its layer). The typed text is an `aria-hidden`
overlay over an unchanged `placeholder`. All of it is the palette's own CSS (`palette-styles.tsx`)
and stops under reduced motion.

## The inline-form pattern

The palette can't render a page's "Add X" dialog (it is already inside a dialog). The refactor is
always the same:

1. **Extract the form** into `XForm({ open = true, onDone, onCancel })`: no `Dialog`, no
   trigger. Reset it when `open` flips to false with a render-time comparison, not a
   `useEffect` (lint flags a setter called synchronously in an effect):
   ```ts
   const [wasOpen, setWasOpen] = useState(open);
   if (wasOpen !== open) {
     setWasOpen(open);
     if (!open) form.reset(defaultValues);
   }
   ```
2. **Shrink the page's component** to a trigger, its own `Dialog`, and the form. Keep the page's
   `?flag=true` deep link: it is the fallback when the palette can't run the form in place.
3. **Add an adapter** in the host's inline-forms file.
4. **Register it lazily** (`lazy(() => import(...))`), so a page's module graph stays out of the
   palette's chunk, then `kind: "form", formTitle, Form`.

**Why it's safe:** such forms read the impersonated tenant straight from the store, which is safe
only because a command is confined to its one layer (these are `dashboard` commands). Don't lift
one onto a `crossLayerOnly` or multi-layer command without adding scoping back.

## Search, ranking and ordering

- **Grouped view (empty box)**: groups in first-seen order, which is "current layer's commands in
  registry order". `LEADING_GROUPS` pins a few groups first (`Projects`, `Switch Project`,
  `Filter`, `Go to`, `Environments`), mainly so `Environments` doesn't sink on the dashboard,
  which has no Environments page to anchor it.
- **Within a group**: the entity's `View …` page, its commands, then instances (projects by name;
  environments dev → prod).
- **Project rows** sit under "Projects" on the console and "Switch Project" elsewhere, named by
  the project alone; environment names go in the description, not the keywords ("prod" finds
  environments, not every project).
- **Ranked view (typing)**: one relevance-ordered "Results" group (`scoreCommand`, `rank.ts`),
  ties by registry order. Each row's group is one of its keywords. Multi-word queries match term
  by term in any order; punctuation and spacing are ignored; fuzzy matches start at a word and
  skip sentence-length keywords. `elsewhere` rows rank into their own "Elsewhere" group.
- **Recent**: frecency per row id (switches included), shown only with an empty box, removed from
  their normal group.
- **Shortcuts**: `formatShortcut` / `matchesShortcut`, bound globally while the palette is mounted.

## Permission gating

The host decides whether a command's `grant` hides it. Recommended: treat an **unknown** grant as
allowed and hide only on a grant _positively known_ to be missing. The palette is mounted
globally, and from inside an impersonated environment a project-scoped grant check can return
nothing; treating that as denied hides every project command. The page a command opens must
enforce its own grant: the palette's check is a convenience, not the security boundary.

## Testing

The engine's unit tests live here (`rank.test.ts`, `typewriter-placeholder.test.tsx`,
`shared-commands.test.tsx`). The whole palette is tested in each host through its wrapper, so the
test covers the real registry; the wrapper's imports (router, stores, the app's hooks) are what
it mocks. Under jsdom, cmdk needs `Element.prototype.hasPointerCapture` and `scrollIntoView`
stubbed at the top of any file that mounts `CommandPalette`.

## Adding a command (any host)

1. Pick the **entity** (`group`): an existing one if a sidebar page or sibling command matches.
2. Pick the **layer** and what it **needs**.
3. Pick the **kind**:
   - plain page → `navigate` + `view: true` (named `View <Entity>` automatically);
   - page that opens a dialog via a query flag → `navigate` without `view`, named for the action;
   - pick a target before a (usually destructive) mutation → `pick` with `Picker` / `Confirm`;
   - simple create / edit, one layer → `form` via the inline-form pattern.
4. Add `keywords` for what users type that isn't in the name or description.
5. `destructive: true` only for what deletes or disables (it tints the row and forces a confirm).
6. Add it to your host's test (navigation table for a `navigate`; a dedicated case for `pick` /
   `form`). Your app's guide names the files.

## Porting to a new project

Portable as-is: the `CommandDef` union and the picker / confirm shell; one `Row[]` built from the
registry _and_ the sidebar config; the naming and grouping rules; the arrow rule; lazy inline
forms behind one adapter file. To rethink rather than copy: the three-layer model (keep the shape:
one function resolving the current scope, commands declaring what they need), the optimistic
permission check (only if your checks can return "no answer"), and `LEADING_GROUPS` (build it
from which of _your_ groups lack an anchor page).

# Adopting the Blocks One design in a Blocks application

This guide explains how an application such as **Blocks Utilities** adopts the shared sidebar,
console, frosted components, and language control from **`@seliseblocks/genesis-os`**.
The implementation is on the package repository's `feat/frosted-design-system` branch.

The application consumes the package; it does not copy the sidebar or history-card implementation.
Application routes, API calls, grants, tenant selection, and business state stay in the application.

Read the detailed package references alongside this guide:

- [APP_SHELL.md](./APP_SHELL.md): shell, menus, project picker, console, and project routes.
- [FROSTED_DESIGN.md](./FROSTED_DESIGN.md): surfaces, component markers, and design tokens.
- [COMMAND_PALETTE.md](./COMMAND_PALETTE.md): command layers, shortcuts, and host integration.

## 1. Install a version that contains the new components

The old registry version used by an application may not contain `AppShell`, `PageHeader`,
`DeploymentHistory`, the console helpers, or the `./frosted.css` export. A successful installation
alone does not mean it contains this feature branch.

After the feature branch has been published under `next`, run from the application's `client/`:

```bash
npm install --save-exact @seliseblocks/genesis-os@next
npm run type-check
```

`--save-exact` records the version resolved from `next`. Commit both `package.json` and the lockfile.
For production, install the exact tested version after the package's release process promotes it.

For package development before publishing:

```bash
# In blocks-genesis-react/packages/compose-react:
NODE_OPTIONS=--max-old-space-size=8192 pnpm run build

# In the application's client directory, substitute your actual checkout path:
npm install --no-save --package-lock=false --ignore-scripts /path/to/blocks-genesis-react/packages/compose-react
npm run dev -- --force
```

A local link is a development arrangement. It is replaced by `npm ci`, is not a reproducible CI
dependency, and must be replaced with a published version before shipping the consuming app.
The repository root is a monorepo, not the installable package directory.

For package maintainers: the **Publish npm package** workflow can be run on the feature branch.
It calculates the version from the registry and uses the `next` tag off `main`. Do not run a manual
publish with the checkout's old version number. Publishing is a separate action from pushing Git.

## 2. Start with the correct application files

For Blocks Utilities, these are the adoption points:

| File                                              | Change                                                                                    |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `client/package.json`, `client/package-lock.json` | Install the new shared package.                                                           |
| `client/app/main.tsx`                             | Keep the runtime bootstrap, translations, providers, and application identity.            |
| `client/app/router.tsx`                           | Replace the old console/environment chrome while retaining route guards and child routes. |
| `client/app/layouts/scoped-dashboard-route.tsx`   | Preserve subscription organization scoping, then render the new shell.                    |
| `client/app/constants/navigation-menus.ts`        | Add descriptions, named groups, and the Utilities app block.                              |
| `client/app/models/menu-models.ts`                | Reuse the package's menu type, or extend it without discarding new fields.                |
| `client/app/styles/globals.css`                   | Import frosted CSS and align semantic tokens.                                             |
| `client/tailwind.config.ts`                       | Scan package output; set the radius and font scale.                                       |
| `client/vite.config.ts`                           | Share contexts when linking the package locally.                                          |
| `client/app/components/ui-kits/`                  | Prefer shared primitives, or adapt existing wrappers with the frosted markers.            |

Keep Utilities' existing `BlocksAppLayout` configuration (`name: "blocks-utilities"`), logo URLs,
`QueryProvider`, `NuqsAdapter`, shared `ThemeProvider`, and notification wiring.
Keep its bundled `@fontsource-variable/dm-sans` imports; adding a Google Fonts dependency is unnecessary.

Do not replace authentication flows with preview fixtures. Login still uses the shared `LoginPage`
and the application's existing callback and runtime configuration.

## 3. Import the stylesheet and configure Tailwind

Utilities currently uses Tailwind 3. Keep its existing Tailwind directives and add the CSS import
with the other imports at the top of `app/styles/globals.css`:

```css
@import "@seliseblocks/genesis-os/frosted.css";

@tailwind base;
@tailwind components;
@tailwind utilities;
```

The frosted rules are intentionally unlayered. They can style shared components without copying
the package CSS into the application. CSS imports must precede ordinary style rules.

Ensure `tailwind.config.ts` scans the installed package:

```ts
content: [
  "./index.html",
  "./app/**/*.{ts,tsx}",
  "./node_modules/@seliseblocks/genesis-os/dist/**/*.{js,jsx,ts,tsx}",
],
```

In `theme.extend`, use the Blocks One radius scale:

```ts
borderRadius: { sm: "0.5rem", md: "0.75rem", lg: "1rem" },
boxShadow: {
  "surface-ring": "0 0 0 1px hsl(var(--border))",
  raised: "0 4px 20px hsl(var(--shadow-ink) / 0.08), 0 0 0 1px hsl(var(--border))",
},
```

Keep the app's semantic color mappings such as `border: "hsl(var(--border))"`.
`rounded-sm` must mean 8px, not stock Tailwind's 2px. The font variable can be:

```css
--font-sans: "DM Sans Variable", "DM Sans", system-ui, sans-serif;
```

Use the light/dark foundation values from the table below when aligning the application. All color
values are bare HSL triplets, not `hsl(...)` strings. Keep any additional domain/chart tokens.

| Variable                                                                       | Light          | Dark          |
| ------------------------------------------------------------------------------ | -------------- | ------------- |
| `--background`, `--surface-app`                                                | `214 38% 97%`  | `218 42% 9%`  |
| `--foreground`, `--card-foreground`, `--popover-foreground`, `--high-emphasis` | `219 34% 17%`  | `210 40% 96%` |
| `--card`, `--popover`                                                          | `0 0% 100%`    | `217 35% 13%` |
| `--primary`, `--ring`                                                          | `206 100% 35%` | `204 86% 58%` |
| `--primary-foreground`                                                         | `0 0% 100%`    | `218 42% 9%`  |
| `--secondary`, `--muted`, `--accent`, `--surface-warm`                         | `213 32% 95%`  | `215 32% 18%` |
| `--secondary-foreground`, `--accent-foreground`                                | `219 34% 17%`  | `210 40% 96%` |
| `--muted-foreground`                                                           | `215 16% 44%`  | `215 17% 67%` |
| `--medium-emphasis`                                                            | `216 25% 30%`  | `213 24% 85%` |
| `--low-emphasis`                                                               | `215 16% 58%`  | `215 15% 57%` |
| `--border`, `--input`, `--sidebar-border`                                      | `214 28% 90%`  | `214 27% 24%` |
| `--sidebar-background`                                                         | `214 45% 98%`  | `217 37% 12%` |
| `--sidebar-foreground`                                                         | `216 25% 30%`  | `214 20% 78%` |
| `--sidebar-primary`                                                            | `206 100% 35%` | `204 86% 58%` |
| `--sidebar-ring`                                                               | `206 100% 35%` | `204 86% 62%` |
| `--sidebar-primary-foreground`                                                 | `0 0% 100%`    | `218 42% 9%`  |
| `--sidebar-accent`                                                             | `213 32% 95%`  | `215 32% 18%` |
| `--sidebar-accent-foreground`                                                  | `219 34% 17%`  | `210 40% 96%` |
| `--shadow-ink`                                                                 | `219 34% 17%`  | `0 0% 0%`     |

Apply light values in `:root` and dark values in `.dark` or `:root[class~="dark"]`.
Keep the existing status/destructive tokens accessible in both themes.

For a Tailwind 4 application instead: use its `@import "tailwindcss"`, add an explicit `@source`
for the package's `dist` output, set `--radius-sm/md/lg`, and map CSS colors with `@theme`.
If a frosted surface overrides semantic variables locally, its `--color-*` aliases must follow
those values; see the Tailwind 4 note in `FROSTED_DESIGN.md`.
The package already uses explicit `var()` utilities for sidebar widths and popup origins.
Do not bring across Release's former CSS compatibility selectors.

## 4. Keep one menu model for navigation, headings, and search

Use the shared type:

```ts
import type { Menu } from "@seliseblocks/genesis-os/types";
```

Retain menu ids: grants, saved pins, and application code may depend on them.
Add translated `desc` values to entries, and an `app` separator for the Utilities block.
A minimal structural example follows; `t` is the application's translation function.
Retain the complete existing menu tree in the real migration.

```tsx
import { CreditCard, Home, Layers } from "lucide-react";
import type { Menu } from "@seliseblocks/genesis-os/types";

export function getNavigationMenus(t: (key: string) => string): Menu[] {
  return [
    { type: "menu", id: "overview-project", name: t("NAV.OVERVIEW"), desc: t("NAV.OVERVIEW_DESCRIPTION"), path: "/app/dashboard", icon: Home },
    { type: "separator", id: "separator-utilities", app: "Utilities" },
    { type: "menu", id: "payment", name: t("NAV.PAYMENTS"), desc: t("NAV.PAYMENTS_DESCRIPTION"), path: "/app/payment", icon: CreditCard },
    { type: "menu", id: "subscription", name: t("NAV.SUBSCRIPTIONS"), desc: t("NAV.SUBSCRIPTIONS_DESCRIPTION"), path: "/app/subscription/plans", icon: Layers },
  ];
}
```

Register the new keys in the application's i18n namespace. Derive menus inside a hook/component
that reacts to language changes; a module-level translated constant will not update after switching.
A separator with `label` creates a collapsible group; a separator with `app` starts an app block.

`AppShell` filters disabled and configured blocked entries and separates project/environment scopes.
Continue applying the application's own grants and feature visibility rules as well.

### Preserve Utilities' organization context

Utilities already transforms subscription links through `withSubscriptionOrganizationScope` in
`layouts/scoped-dashboard-route.tsx`. Keep that transformation and its tests. In particular,
`?organizationId=...` must survive switching between subscription pages.

Apply organization scoping first, then inject the environment id. Do not replace the wrapper with
an unscoped `AppShell` and lose these query parameters.

```ts
function scopeToEnvironment(menus: Menu[], itemId: string): Menu[] {
  return menus.map((menu) => {
    if (menu.type === "separator") return menu;
    const globalOrProject = /^\/app\/(?:project|console|profile)(?:[/?#]|$)/.test(menu.path);
    const path = !globalOrProject && menu.path.startsWith("/app/") && !menu.path.startsWith(`/app/${itemId}/`) ? menu.path.replace(/^\/app\//, `/app/${itemId}/`) : menu.path;
    return { ...menu, path, children: menu.children && scopeToEnvironment(menu.children, itemId) };
  });
}
```

Only rewrite the prefix; preserve the query string and hash. Use the same final menu tree for the
sidebar and command palette. Review any existing `redirectPaths` or app-forwarding behavior before
retiring the old `DashboardRoute`; that behavior is not automatically supplied by `AppShell`.

## 5. Replace layout chrome, retaining the session guards

Utilities currently calls the old `DashboardRoute` inside `ScopedDashboardRoute`. Its new
structure should be:

```text
AuthResolver → ProtectedGuard → environment route
  → ImpersonationChecker → ImpersonationSynchronizer
    → optional existing RightSidePanelProvider
      → host UtilitiesShell → shared AppShell
        → frosted page frame → Outlet → existing Utilities pages
```

For example, after calculating the organization-scoped menus described above:

```tsx
import { Navigate, Outlet, useParams } from "react-router";
import { ImpersonationChecker, ImpersonationSynchronizer } from "@seliseblocks/genesis-os/guards";

// UtilitiesShell is the host wrapper described in section 7.
function EnvironmentRoute({ menus }: { menus: Menu[] }) {
  const { itemId } = useParams();
  if (!itemId) return <Navigate to="/app/console" replace />;
  return (
    <ImpersonationChecker>
      <ImpersonationSynchronizer>
        <UtilitiesShell navigationMenus={scopeToEnvironment(menus, itemId)}>
          <div className="frost-backdrop frost-scope min-h-full px-5 pb-8 pt-5 sm:px-8 lg:pb-10 lg:pt-6">
            <Outlet />
          </div>
        </UtilitiesShell>
      </ImpersonationSynchronizer>
    </ImpersonationChecker>
  );
}
```

Keep the existing `/app/:itemId/...` child routes in `router.tsx`, including payment results,
providers, plans, invoices, credit offers, and other Utilities modules. No endpoint or business
handler needs to be rewritten for a visual migration.

If retaining the right panel, keep its provider and adapt its offset to the 64px top bar. Keep any
panel-width reservation on the inner content wrapper. Do not mount a second legacy sidebar/header.
Put page padding in one place; remove duplicated page-sized padding from descendant layouts.

For `/app/console` and `/app/profile`, keep `ImpersonationChecker` plus `ImpersonationTerminator`,
then render `UtilitiesShell` **without** `navigationMenus`. This gives the top-bar-only shell.

The full console/project picker also links to `/app/project/:tenantGroupId/...`.
Provide the application's project-overview routes and access checks before exposing those
features, or arrange supported navigation to the central console. Never leave these links going
to a catch-all login redirect. `APP_SHELL.md` describes the required project route, loading, grant,
and store synchronization behavior. Only add menu entries for pages the application supports.

## 6. Adopt the console page without losing its controls

Inside the console's top-bar-only shell, render the shared `ConsolePage`. Keep the environment
filter in the URL and the city preference in the shared hook:

```tsx
import { useSearchParams } from "react-router";
import { ConsolePage, GreetingLine } from "@seliseblocks/genesis-os/pages";
import { useWorkspaceCityPreference } from "@seliseblocks/genesis-os/hooks";

function UtilitiesConsolePage({ openCommands }: { openCommands: () => void }) {
  const [params, setParams] = useSearchParams();
  const { visible, setVisible } = useWorkspaceCityPreference();
  const setFilter = (environment?: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (environment) next.set("environment", environment);
        else next.delete("environment");
        return next;
      },
      { replace: true },
    );
  return (
    <div className="frost-backdrop frost-scope flex min-h-full flex-col">
      <ConsolePage greeting={<GreetingLine />} canCreateProject environmentFilter={params.get("environment") ?? undefined} onEnvironmentFilterChange={setFilter} onClearEnvironmentFilter={() => setFilter(undefined)} showCity={visible} onHideCity={() => setVisible(false)} onOpenCommands={openCommands} />
    </div>
  );
}
```

Set `canCreateProject` from the app's actual access rules. Without `onOpenCommands` the console
search is a real name filter; with it, the field opens the host's palette. The shared shell does
not create the palette or keyboard listener for you.

## 7. Wire the command palette and environment switcher

Create a host `UtilitiesShell` wrapper around `AppShell` and `CommandPalette`.
It owns the open state, keyboard listener, permission-aware commands, and environment entry flow.
Use one context/callback so both the sidebar search button and console search field open it.

These are the relevant public imports:

```ts
import { AppShell } from "@seliseblocks/genesis-os/layouts";
import { CommandPalette, matchesShortcut, resolveSharedCommands, useCommandLayer, useThemePaletteActions } from "@seliseblocks/genesis-os/components";
import { useNavSections, useGetProjects, useStartImpersonation } from "@seliseblocks/genesis-os/hooks";
import { useProjectStore } from "@seliseblocks/genesis-os/store";
```

Use `useNavSections(finalMenus, { scope: "dashboard" })` for the same filtered navigation the
sidebar uses. Build the palette's `commands` prop from `resolveSharedCommands(layer)` and a scope:

```ts
const commands = {
  ...resolveSharedCommands(layer),
  scope: { layer, itemId, tenantGroupId: selectedTenantGroup ?? undefined, projectName: selectedProject?.name, environmentName: selectedProject?.environment },
};
```

Pass `useThemePaletteActions()` as `actions`. Bind Cmd/Ctrl+K once with `matchesShortcut`,
prevent the browser default, ignore repeated/composing events, and remove the listener on unmount.
`onOpenCommands` on `AppShell` and on the console page must call the same `setOpen(true)`.

### Enter an environment safely

The workspace picker and palette must share the following sequence:

1. Ignore disabled environments, an already selected environment, or a switch already in flight.
2. Await `useStartImpersonation().mutateAsync({ targeted_tenant_id: project.tenantId })`.
3. Only after that succeeds, call `setTenantGroup(project.tenantGroupId)` and
   `setSelectedProject(project)` on the shared project store.
4. Navigate to `/app/${project.itemId}/dashboard`.
5. On failure, show the app's error toast, keep the current route/selection, and release the in-flight guard.

Pass that callback to **both** `AppShell.onEnterEnvironment` and
`CommandPalette.onEnterEnvironment`. The shell's default selection callback is not a substitute
for an application's confirmed impersonation flow.

Fetch project lists only while a picker/palette needs them. Pass current-group environments for
the environment rows. Supply `projectGroups` only when their project-overview destinations exist
and their access guards are implemented. Register Utilities-specific commands against real routes
and grants. Keep their ids, layer, `needs`, labels, and shortcuts consistent with `COMMAND_PALETTE.md`.

Pins and order are stored locally by default. For cross-device persistence, pass a
`SidebarPreferencesAdapter` through `AppShell.preferences` backed by an existing user-preference API.
Do not invent a persistence endpoint or grant as part of the visual migration.

## 8. Migrate page components through shared primitives

Prefer imports from the package instead of continuing to maintain duplicate UI implementations:

```ts
import { Button, Card, CardHeader, CardTitle, CardContent, Input, Textarea, SelectTrigger, DialogContent, SheetContent, Tabs, TabsList, TabsTrigger, TabsContent, Skeleton, PageHeader, Tooltip, TooltipTrigger, TooltipContent } from "@seliseblocks/genesis-os/components";
```

Migrate a local wrapper only when its existing props/variants/ref behavior remain compatible.
Application-specific variants can remain in a thin wrapper. Do not blindly replace every file
with a re-export and break the callers' contracts.

If keeping local primitives temporarily, apply the package's styling contract:

| Existing application component          | Adoption                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------- |
| Card root                               | Add `data-card=""`; avoid a second opaque inner panel.                    |
| Skeleton                                | Add `data-skeleton=""`.                                                   |
| Input, textarea, select trigger         | Add `frost-field`.                                                        |
| Outline button                          | Add `frost-outline`.                                                      |
| Dialog/drawer/sheet content             | Add `modal-glass`.                                                        |
| Dialog overlay                          | Add `frost-overlay`.                                                      |
| Side-sheet overlay                      | Add `frost-overlay frost-overlay-plain` so it dims without blurring.      |
| Dropdown/select/popover/tooltip content | Add `frost-pop`.                                                          |
| Tabs list / tab                         | Add `frost-tabs` / `frost-tab`; retain Radix state and keyboard behavior. |

For an empty state inside a glass card, use `bg-transparent` on the inner layout. A white
`bg-background` child can cover the glass even when the outer card is correct.
Use primary-tinted empty-state icon tiles and semantic muted text rather than raw gray palettes.

Use one `PageHeader` per routed page: translated title, a one-line description, and optional
actions. Prefer the corresponding menu entry's name/description. Use shape-matched skeletons for
page loading; retain spinners for actions such as submitting a payment.

Put table search/filters and the table in one glass card, use continuous divided rows, and keep
count/pagination in one footer. In a card containing another card, keep the nested surface flat.

The shared sidebar owns the language control. Its button has a **transparent background and
visible border**, and its solid bordered menu opens upward. It uses the project's language list
and hides when the project offers fewer than two languages. Configure the existing localization
service URL and project key; do not hardcode a fake language list to make the control appear.
Keep the shared `ThemeProvider` and do not override the button with `border-0` or a white fill.

## 9. Use shared history components only where the application needs them

Utilities does not need to add a deployment-history feature just to adopt the design.
For an application that already has build/deployment history, render the shared component:

```tsx
import type { ReactNode } from "react";
import { DeploymentHistory, type DeploymentHistoryItem } from "@seliseblocks/genesis-os/components";

// The app maps its API records to DeploymentHistoryItem[]; no package-specific API is required.
function HistoryPanel({ items, total, rangeLabel, pagination }: { items: DeploymentHistoryItem[]; total: number; rangeLabel: string; pagination: ReactNode }) {
  return <DeploymentHistory title="Deployment history" count={total} items={items} footer={rangeLabel} footerActions={pagination} />;
}
```

Translate the title in real application code. Each item supplies `id`, `title`, a status node,
optional `detail` and scan `actions`, `startedAt`, formatted `startedLabel`, a `duration` node,
`openLabel`, and `onOpen`. Each scan action supplies `id`, `label`, optional `icon`, and `onSelect`.
The host keeps sorting, live status subscriptions, live duration calculation, and pagination state.
Use `embedded` for a latest-build section inside another card; it does not create a second glass card.

## 10. Local linking and runtime configuration

When linking a separate source checkout, share the host's context-bearing dependencies in Vite:

```ts
resolve: {
  dedupe: ["react", "react-dom", "react-router", "@tanstack/react-query",
    "@tanstack/query-core", "nuqs", "zustand"],
  // Keep the application's existing aliases here.
},
```

This avoids duplicate React Query/Nuqs contexts. If TypeScript resolves React or library types from
two checkouts, align the dependency/type versions and, where needed, resolve those imports to the
host's installed copies in its TypeScript configuration. Do not hide the mismatch with broad casts.

Keep runtime bootstrap imports before module-scope API clients. Preserve production runtime
configuration and local `.env.local`; commit placeholders/examples, never real project keys or tokens.
Do not change service URLs or OIDC client identities simply to adopt new components.

When a local hostname points at `127.0.0.1`, its dev-server API proxy must still target the remote
backend or a running local API. Do not proxy back to the frontend itself. Keep TLS server-name/Host
handling correct if pinning a remote IP. For Utilities' local HTTPS, use its existing
`BLOCKS_SSL_CERT` / `BLOCKS_SSL_KEY` configuration and host allowlist.

If the page is blank before any API call, inspect module-loading errors first. An old package may
lack `./frosted.css` or shell exports; an interrupted install may leave incomplete dependencies.
After installing/rebuilding the correct package, restart Vite with `--force` for an
`Outdated Optimize Dep` error. Do not work around it by bypassing auth or rendering fake data.

## 11. Validate before shipping

From the application's client directory:

```bash
npm run type-check
npm test
npm run build
```

Utilities' build writes to its API host's `wwwroot`; account for that when running it locally.
Use a temporary Vite output directory for an isolated frontend build if appropriate.

Verify the real integration and use browser fixtures only for controlled visual tests:

- Desktop: 256px sidebar, content beside it, fixed 64px top bar, no duplicate chrome.
- Phone: 280px drawer, closes after navigation, no horizontal page overflow.
- Light/dark: glass cards, solid fields, legible labels/statuses, visible focus indicators.
- Language: transparent bordered trigger, upward menu, actual available languages, labels update.
- Search: button and Cmd/Ctrl+K open one palette; only supported, permitted destinations are offered.
- Session switching: confirm the tenant before updating selection or navigating; failure leaves the old route.
- Utilities subscriptions: `organizationId` survives sidebar, palette, and detail-page navigation.
- Loading/empty/error states: no white panel covering glass, no page-level action spinner, useful retry paths.
- Existing payment, provider, billing, subscription, invoice, and credit flows remain functional.
- Reduced motion/transparency and keyboard-only navigation still work.

Commit the application dependency/lockfile, shell wiring, menu/i18n changes, and component adoption
only after these checks. Keep shared visual fixes in the package so every consuming application
gets them from the next package release.

---
"@seliseblocks/genesis-os": minor
---

New: Blocks One's app shell, so every Blocks app can take its sidebar, top bar and project frame. Additive; `ConsoleLayout`, `DashboardLayout` and `SidebarMenuDesktop` are unchanged.

- Layouts: `AppShell` (sidebar + top bar with `navigationMenus`; the console shell without) and `ProjectOverviewLayout` (impersonation guards, the sidebar narrowed to the Project group, the frosted page frame). The shell mounts no palette: the sidebar's search button calls `onOpenCommands`.
- Components: `AppSidebar` (brand, search button, workspace switcher, accordion groups, pinned pages and drag-to-reorder app blocks, appearance / language / account footer), `AppTopbar`, `TopbarBreadcrumbs`, `BreadcrumbTrailProvider` / `useSetBreadcrumbTrail`, `ProjectSwitcher`, `PageHeader`, `SectionHeading`, `PageSkeleton`.
- Nav model: `useNavSections`, `groupMenus`, `arrangeSections` and the pin helpers, `useSidebarLayoutStore` (localStorage `console-sidebar-layout`), `useSidebarPreferencesSync(adapter?)` for an optional server copy, `projectLandingPath`, `canOpenProject`. `Menu` separators gain optional `label`, `icon`, `defaultOpen` and `app`; menus gain `paletteName`; `MenuItem` is exported.
- `ThemeSwitcher` gains `variant="segmented"` (and `showLabels`); `UserDropdownMenu` gains `trigger`, `align` and `showThemeToggle`; `SidebarProvider` gains `keyboardShortcut` (default on), `Sidebar` gains `mobileWidth`; `useSidebar` is exported. Text is in `genesis.shared` (`APP_SIDEBAR.*`, `APP_TOPBAR.*`, new `THEME_SWITCHER.*` keys).

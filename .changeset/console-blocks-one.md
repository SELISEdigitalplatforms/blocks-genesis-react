---
"@seliseblocks/genesis-os": minor
---

The console (`ConsolePage`, "Your projects") is now Blocks One's.

- `ConsolePage` gains optional props, so existing callers keep compiling: `greeting`, `environmentFilter`, `onEnvironmentFilterChange`, `onClearEnvironmentFilter`, `showCity`, `onHideCity`, `onOpenCommands`. The page is one 1280px column: greeting, "Your projects" with a summary (projects, environments, domains, production, shared), a toolbar (search, Create project up to 10 owned projects, grid/list), project cards (folder icon, environment tags in their shades, access badge, repositories, last update) or row-card list, the first-run welcome card, then the resources. With `onOpenCommands` the search box opens the host's command palette; without it, it filters projects by name. Text is in `genesis.console`.
- New: the workspace city (`ProjectCity`, `ProjectCitySkeleton`), shown with `showCity`: the workspace as an isometric district, a tower per project and a floor per environment, with a 2D street view, time-of-day and environment chips.
- New for hosts: `GreetingLine` (time-of-day greeting with the user's first name) and `useWorkspaceCityPreference` (whether the city is up, persisted as `console-workspace-city`).
- New in `components`: `Folder3D`, `EnvironmentSwatch`, `EnvironmentDot` and the environment shade ramp (`environmentFill`, `getEnvironmentShade`, `getEnvironmentRank`).
- `IProjectGroup` gains optional `description` and `repositoryLinks`.
- `frosted.css`: cards marked `data-lift` keep their hover lift on glass, `data-linked` cards their primary ring, `frost-hover-fill` fills on hover, and `table[data-layout="row-cards"]` rows stay solid inside `frost-scope`.

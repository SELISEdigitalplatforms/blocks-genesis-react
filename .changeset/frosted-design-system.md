---
"@seliseblocks/genesis-os": minor
---

Frosted design (Blocks One look), opt-in.

- New `@seliseblocks/genesis-os/frosted.css`: plain CSS hosts import after their tokens. It turns on the frosted look: dialogs, sheets, drawers and alert dialogs frosted (sheets dim without blurring), menus, selects, popovers, hover cards and tooltips as frosted pop-overs, underline tabs, thin scrollbars, and, inside a `frost-backdrop frost-scope` page frame, glass cards and tables, solid white fields and option cards, glass outline buttons and glass skeletons. See `FROSTED_DESIGN.md`.
- Components carry the marker classes and attributes the stylesheet targets (`modal-glass`, `frost-pop`, `frost-field`, `frost-outline`, `frost-tabs` / `frost-tab`, `frost-overlay`, `data-card`, `data-skeleton`). Without the stylesheet nothing looks different.
- `Tooltip` renders through a portal (no longer cropped by cards or scroll containers) and carries its own provider (works without a `TooltipProvider`).
- `LanguageSelector` gains `variant="sidebar"`: Blocks One's sidebar control, a framed row opening upward into a list with each language's code.
- Inside Blocks OS (`name: "blocks-os"`), the app switcher no longer lists Data, Logic, Localization and Monitor, which are part of OS.
- New: the ⌘K command palette engine (`CommandPalette`, `SHARED_COMMANDS`, the pick / confirm shell, ranking, recents, shortcuts), moved here from app-kit so every Blocks app uses one copy. Its rules are in `COMMAND_PALETTE.md`; text comes from `genesis.shared` (`COMMAND_PALETTE.*`). `DialogContent` gains an optional `overlayClassName`.

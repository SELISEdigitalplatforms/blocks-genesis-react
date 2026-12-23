---
"@seliseblocks/genesis-os": minor
---

A closed platform banner can show again after a set number of hours. When `GetActive` returns `reopenAfterHours` for a banner, closing it hides it for that long in that browser; it then comes back by itself, also in a tab that stays open. Without it (an older API, or an admin who left it empty) a closed banner stays closed until it is edited, as before. The close time is stored next to the closed version, under `platform-banner:closed-at:{id}`. A banner closed before this version has no close time, so it shows once more if it has hours. `IPlatformBanner` gains the optional `reopenAfterHours`.

---
"@seliseblocks/genesis-os": patch
---

The notification socket registers one handler per notify method. It now removes its handlers when the notification configs are fetched again or the hook unmounts, so a message is no longer dispatched (and handled by the app) once per refetch: a finished export downloaded once, not several times.

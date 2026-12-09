---
title: "Domain Glossary - Persistence and JSON exchange"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.4.0"
---
# Domain Glossary - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas | One infinite surface that holds one EventStorming map. A canvas id names it. | board, map | board-model, sync-server, canvas-web |
| Sticky | One note on a canvas, with a kind, text, and a position | sticky note, element | board-model, canvas-web |
| Canvas state | The full Yjs state of one canvas, as bytes | document state | sync-server |
| Store | The write of a canvas state to PostgreSQL | save, persist | sync-server |
| Load | The read of a stored canvas state when the first client opens a canvas | fetch | sync-server |
| Migration | A numbered SQL file that changes the database schema once | schema change | sync-server |
| Canvas file | A JSON file in the `eventstorming-canvas` format, version 1 | export file | board-model, canvas-web |
| Export | The download of a canvas as a canvas file | save as JSON | board-model, canvas-web |
| Merge import | The load of a canvas file that adds absent stickies and skips known ids | import | board-model, canvas-web |
| Memory storage | The mode with no database, where a canvas lives only in server memory | in-memory mode | sync-server, e2e |

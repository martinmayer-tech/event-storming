---
title: "Story Map - 0000004-persistence-export"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000004-persistence-export

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Keep a map | Edit a canvas and close the browser | US-002 | REQ-002 |
| Keep a map | Return after every collaborator has left | US-002 | REQ-002 |
| Keep a map | Reopen a canvas after a server restart | US-001 | REQ-001 |
| Keep a map | Start the stack for the first time | US-001 | REQ-001 |
| Move a map | Download a canvas as JSON | US-003 | REQ-003 |
| Move a map | Load a JSON file into a canvas | US-004 | REQ-004 |
| Move a map | See why a file failed | US-004 | REQ-004 |
| Move a map | Export or import through an API | none | gap: out of scope |
| Recover a map | Restore a canvas from a database backup | none | gap: out of scope |
| Recover a map | Undo an import | none | gap: out of scope |

## Gaps

- Export or import through an API: row 0000007 adds the agent API with scoped tokens.
- Restore from a database backup: operators back up the volume with `pg_dump`. The north star asks for no backup feature.
- Undo an import: row 0000009 adds edit history. A merge import never removes or changes a sticky, so it needs no undo now.

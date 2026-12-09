---
title: "Story Map - 0000002-eventstorming-stickies"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000002-eventstorming-stickies

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Hold typed stickies | Add a sticky with a kind | US-001 | REQ-001 |
| Hold typed stickies | Read an old sticky with no kind as a domain event | US-001 | REQ-001 |
| Hold typed stickies | Change the text, kind, or position of a sticky | US-001 | REQ-001 |
| Hold typed stickies | Delete a sticky | US-001 | REQ-001 |
| Hold typed stickies | Reject an unknown kind | US-001 | REQ-001 |
| Follow the notation | Pick a sticky kind before adding | US-002 | REQ-002 |
| Follow the notation | Read the legend of the eight kinds | US-002 | REQ-002 |
| Follow the notation | Tell kinds apart by colour, size, shape, and name | US-002 | REQ-002 |
| Change the map | Edit the text and kind of a sticky | US-003 | REQ-003 |
| Change the map | Move a sticky by drag | US-003 | REQ-003 |
| Change the map | Move a sticky through position fields | US-003 | REQ-003 |
| Change the map | Delete a sticky | US-003 | REQ-003 |
| Keep one map | See a collaborator's edit, move, and delete | US-004 | REQ-004 |
| Keep one map | Converge when a delete meets a concurrent edit | US-004 | REQ-004 |
| Change the map | Pan and zoom to reach a far sticky | none | gap: out of scope |
| Change the map | Undo a delete | none | gap: out of scope |
| Change the map | Move a sticky with the arrow keys | none | gap: out of scope |

## Gaps

- Pan and zoom to reach a far sticky: roadmap row 3 (0000003-infinite-canvas) owns it.
- Undo a delete: the edit history of roadmap row 9 (0000009-presence-history) owns it.
- Move a sticky with the arrow keys: roadmap row 11 (0000011-accessibility) owns full keyboard coverage. The position fields of REQ-003 give keyboard users a path now.

---
title: "Test Coverage: Board Model"
summary: "The tests that cover the board model."
status: "active"
version: "0.4.0"
---
# Test Coverage - Board Model

**Component:** board-model
**Suites:** `src/board-model/test/board-model.test.ts`, `src/board-model/test/sticky-kinds.test.ts`, and `src/board-model/test/canvas-json.test.ts` (Vitest)

## Counts

| Kind | Cases |
|------|-------|
| Unit | 49 |
| Integration | 0 |
| End-to-end | 0 |

## Cases: board-model.test.ts

| Case | Covers |
|------|--------|
| AC-1 | A new document lists no stickies |
| AC-2 | Adding "Order placed" at (10, 20) lists one sticky with a UUID id |
| AC-3 | Two documents converge when each applies the other's updates in reverse order |
| Validation | Text of 501 characters throws `RangeError` and writes nothing. Text of 500 characters passes. |
| Validation | Coordinates that are not finite throw `RangeError` and write nothing |
| Ordering | `listStickies` sorts by `createdAt`, then by id |

## Cases: sticky-kinds.test.ts (REQ-001)

| Case | Covers |
|------|--------|
| Kinds | `STICKY_KINDS` lists the eight ids in legend order |
| AC-1 | An old sticky with no kind reads `domain-event`. A new "Place order" reads `command`. |
| Default | `addSticky` with no kind writes `domain-event` |
| AC-2 | An update of kind and x writes only those fields, in one update |
| AC-2 | An update with unchanged values writes nothing |
| AC-2 | An update with the kind "note" throws `RangeError` and writes nothing |
| Validation | `updateSticky` rejects long text and coordinates that are not finite, with no write |
| Validation | `addSticky` rejects an unknown kind, with no write |
| Unknown id | `updateSticky` returns `false` and writes nothing |
| Delete | `deleteSticky` removes the sticky and returns `true`, then `false` |
| AC-3 | A delete wins over a concurrent text edit in both documents |

## Cases: canvas-json.test.ts (REQ-003 and REQ-004)

| Case | Covers |
|------|--------|
| REQ-003 AC-1 | Export lists stickies in `listStickies` order, with exactly six keys each |
| REQ-003 AC-2 | The header holds the format, the canvas id, and an ISO timestamp |
| REQ-003 AC-3 | An empty canvas exports an empty list |
| Export purity | Export writes nothing, and the timestamp defaults to the current time |
| Serialise | 2-space indent, a trailing newline, and a round trip through parse |
| Parse limits | Text over 5 MB fails. More than 10,000 stickies fail, and exactly 10,000 pass. |
| Parse header | Invalid JSON, a wrong format or version, a bad `exportedAt`, and a bad `stickies` value fail |
| Parse sticky | A bad entry, id, duplicate id, kind, text, coordinate, or `createdAt` fails. An upper-case UUID passes. |
| Parse output | Extra keys drop, the result is a fresh object, and no document changes |
| REQ-004 AC-1 | Import adds absent stickies and keeps each id and `createdAt` |
| REQ-004 skip | Import keeps an edited sticky that has the same id |
| REQ-004 AC-2 | A repeat import adds 0 |
| REQ-004 merge | Import merges into a canvas that holds other stickies. A worst-case file of 10,000 stickies emits 40 updates, each under 1 MiB. |
| REQ-004 sync | Imported stickies reach a second document |

## Gaps

- No unit test covers empty text. `addSticky` accepts it.
- The `sync-server` integration tests and the end-to-end suite exercise this package through real providers.

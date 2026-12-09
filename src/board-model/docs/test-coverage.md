---
title: "Test Coverage: Board Model"
summary: "The tests that cover the board model."
status: "active"
version: "0.1.0"
---
# Test Coverage - Board Model

**Component:** board-model
**Suites:** `src/board-model/test/board-model.test.ts` and `src/board-model/test/sticky-kinds.test.ts` (Vitest)

## Counts

| Kind | Cases |
|------|-------|
| Unit | 17 |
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

## Gaps

- No unit test covers empty text. `addSticky` accepts it.
- The `sync-server` integration tests and the end-to-end suite exercise this package through real providers.

---
title: "Test Coverage: Board Model"
summary: "The tests that cover the board model."
status: "active"
version: "0.1.0"
---
# Test Coverage - Board Model

**Component:** board-model
**Suite:** `src/board-model/test/board-model.test.ts` (Vitest)

## Counts

| Kind | Cases |
|------|-------|
| Unit | 6 |
| Integration | 0 |
| End-to-end | 0 |

## Cases

| Case | Covers |
|------|--------|
| AC-1 | A new document lists no stickies |
| AC-2 | Adding "Order placed" at (10, 20) lists one sticky with a UUID id |
| AC-3 | Two documents converge when each applies the other's updates in reverse order |
| Validation | Text of 501 characters throws `RangeError` and writes nothing. Text of 500 characters passes. |
| Validation | Coordinates that are not finite throw `RangeError` and write nothing |
| Ordering | `listStickies` sorts by `createdAt`, then by id |

## Gaps

- No unit test covers empty text. `addSticky` accepts it.
- The `sync-server` integration tests and the end-to-end suite exercise this package through real providers.

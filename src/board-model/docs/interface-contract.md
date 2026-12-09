---
title: "Interface Contract: Board Model"
summary: "The exports of the board model package."
status: "active"
version: "0.1.0"
---
# Interface Contract - Board Model

**Component:** board-model
**Package:** `@event-storming/board-model`
**Entry:** `src/index.ts`, consumed as TypeScript source with no build step

## Exports

| Export | Kind | Contract |
|--------|------|----------|
| `MAX_STICKY_TEXT_LENGTH` | constant | `500` |
| `StickyInput` | type | `{ text: string; x: number; y: number }` |
| `Sticky` | type | `StickyInput` plus `id: string` and `createdAt: number` |
| `addSticky(doc, input)` | function | Writes one sticky to `doc` and returns it |
| `listStickies(doc)` | function | Returns every sticky in `doc`, sorted |

## addSticky

- Input: a `Y.Doc` and a `StickyInput`.
- Output: the written `Sticky`. The id comes from `crypto.randomUUID()`. `createdAt` comes from `Date.now()`.
- Errors: throws `RangeError` when `text` holds more than 500 characters. Throws `RangeError` when `x` or `y` is not a finite number.
- On error the function writes nothing.
- Effect: sets key `id` in the `stickies` map to a nested `Y.Map` with `id`, `text`, `x`, `y`, and `createdAt`.

## listStickies

- Input: a `Y.Doc`.
- Output: an array of plain `Sticky` objects. An empty document gives `[]`.
- Order: ascending `createdAt`, then ascending `id` for ties. Two documents with the same state list the same order.

## Document schema

| Path | Type | Key |
|------|------|-----|
| `doc.getMap("stickies")` | `Y.Map<Y.Map<unknown>>` | sticky UUID |

The full field table lives in `src/sync-server/docs/data-contract.md`.

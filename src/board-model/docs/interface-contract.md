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
| `STICKY_KINDS` | constant | The eight kind ids in legend order (ADR-0006) |
| `DEFAULT_STICKY_KIND` | constant | `"domain-event"` |
| `StickyKind` | type | One id from `STICKY_KINDS` |
| `StickyInput` | type | `{ text: string; kind?: StickyKind; x: number; y: number }` |
| `StickyPatch` | type | `{ text?: string; kind?: StickyKind; x?: number; y?: number }` |
| `Sticky` | type | `{ id: string; kind: StickyKind; text: string; x: number; y: number; createdAt: number }` |
| `isStickyKind(value)` | function | Returns `true` when `value` is one of `STICKY_KINDS` |
| `addSticky(doc, input)` | function | Writes one sticky to `doc` and returns it |
| `updateSticky(doc, id, patch)` | function | Writes the changed fields of one sticky. Returns `false` for an unknown id. |
| `deleteSticky(doc, id)` | function | Removes one sticky. Returns `false` for an unknown id. |
| `listStickies(doc)` | function | Returns every sticky in `doc`, sorted |

`STICKY_KINDS` holds `domain-event`, `command`, `actor`, `policy`, `read-model`, `external-system`, `aggregate`, and `hotspot`. The display names, fills, and sizes live in `canvas-web` (ADR-0006).

## Validation

`addSticky` and `updateSticky` check each given field before any write.

- A `kind` outside `STICKY_KINDS` throws `RangeError`.
- A `text` over 500 characters throws `RangeError`.
- An `x` or `y` that is not a finite number throws `RangeError`.
- On error the function writes nothing.

## addSticky

- Input: a `Y.Doc` and a `StickyInput`.
- Output: the written `Sticky`. The id comes from `crypto.randomUUID()`. `createdAt` comes from `Date.now()`. With no `kind`, the sticky gets `domain-event`.
- Effect: sets key `id` in the `stickies` map to a nested `Y.Map` with `id`, `kind`, `text`, `x`, `y`, and `createdAt`.

## updateSticky

- Input: a `Y.Doc`, a sticky id, and a `StickyPatch`.
- Output: `true` for a known id. `false` for an unknown id, with no write.
- Effect: sets only the patch fields whose value differs, in one transaction. A patch with no change writes nothing.

## deleteSticky

- Input: a `Y.Doc` and a sticky id.
- Output: `true` when the sticky existed. `false` for an unknown id.
- Effect: removes the key from the `stickies` map. A delete wins over a concurrent field update, by `Y.Map` semantics (ADR-0007).

## listStickies

- Input: a `Y.Doc`.
- Output: an array of plain `Sticky` objects. An empty document gives `[]`.
- Default: a sticky with no valid `kind` field reads as `domain-event`. No code rewrites it.
- Order: ascending `createdAt`, then ascending `id` for ties. Two documents with the same state list the same order.

## Document schema

| Path | Type | Key |
|------|------|-----|
| `doc.getMap("stickies")` | `Y.Map<Y.Map<unknown>>` | sticky UUID |

The full field table lives in `src/sync-server/docs/data-contract.md`.

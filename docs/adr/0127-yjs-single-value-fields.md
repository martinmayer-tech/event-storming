---
title: "ADR 0127: Yjs single-value fields"
summary: "The schema check refuses a map entry whose Yjs item holds more than one value."
status: "proposed"
component: "board-model"
version: "0.16.8"
---
# ADR-0127 - Yjs single-value fields

**Feature:** 0000111-yjs-single-value-fields
**Decided by:** agent
**Date:** 2026-12-13T12:51:22Z

## Context

ADR-0020 checks each update against the schema, and S-005 bars unbounded extra data. The check read each field with `Y.Map.get`, which returns the last value of an item. A forged update set `text` to an item of several values. The check saw a short last value and stored 100 KB.

## Decision

- The schema check refuses a map entry whose item holds more than one value.
- The rule covers sticky fields, stickies map entries, and canvas keys.
- `Y.Map.set` writes one value per item, so client edits still pass.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Cap the update size in bytes | Bounds every hidden payload | A valid large import also grows the update | A byte cap does not match the schema rule |
| Check every new struct in the transaction | Covers items outside maps | It walks the struct store on every update | The schema reads only map entries |

## Consequences

- No update stores a value that `Y.Map.get` hides.
- board-model moves to 0.16.8.

## Related ADRs

- ADR-0020 - related-to
- ADR-0024 - related-to

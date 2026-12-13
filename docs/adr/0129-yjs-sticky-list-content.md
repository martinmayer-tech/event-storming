---
title: "ADR 0129: Yjs sticky list content"
summary: "The schema check refuses a sticky map that holds live list content."
status: "accepted"
component: "board-model"
version: "0.16.9"
---
# ADR-0129 - Yjs sticky list content

**Feature:** 0000113-yjs-sticky-list-content
**Decided by:** agent
**Date:** 2026-12-13T13:30:43Z

## Context

ADR-0127 states that no update stores a value that `Y.Map.get` hides. A forged item with no key inside a sticky map is list content. `Y.Map` never reads it, and the check read only keys. A probe stored 300 KB this way.

## Decision

- `checkStickyValue` refuses a sticky map whose list part holds a live item, with the rule `sticky holds list content`.
- The rules for the `stickies` and `canvas` roots stay as they are.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Flag the change in `collectChanges` | Catches it before the schema check | The REST import path and tests call the schema check alone | The schema check is the one place every path shares |
| Refuse any list item, deleted or not | One pointer test | An old canvas with a deleted forged item could never change | Deleted content holds no data after garbage collection |

## Consequences

- No update stores list content inside a sticky.
- board-model moves to 0.16.9.

## Related ADRs

- ADR-0020 - related-to
- ADR-0127 - related-to

---
title: "ADR 0058: Sixth goal second review order"
summary: "The agent adds six rows from a second review of the app, ordered by user impact."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0058 - Sixth goal second review order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-12T05:24:41Z

## Context

The rows that ADR-0047 added all shipped by PR #44. ADR-0047 calls for a review of the app after the last row. A read-only review of the code named five canvas-web defects with file and line cites. The agent read each cite before adding a row. Earlier runs had also noted a mismatch in the canvas file size check and a sync-server manifest without its settings.

## Decision

The agent adds six rows, 0000043 to 0000048, in this order:

1. 0000043 moves focus to a known control when another person deletes the sticky under edit. Today focus falls to the page body with no message.
2. 0000044 resets the History panel's **Load older** state on each open. Today a close during a load leaves the button disabled until a reload.
3. 0000045 clears the Share panel's member list on open and drops stale responses. Today the owner can act on an old list.
4. 0000046 shows a message when sign-out fails. Today the page stays on a canvas that no longer syncs.
5. 0000047 keeps the export link alive until the download starts, and checks the import size in characters. Today a non-ASCII file that export wrote can fail import.
6. 0000048 lists every sync-server setting in its manifest. It has no user impact, so it runs last.

The review found no defect in sync-server input handling. The agent adds further rows as each feature teaches it something. Another review follows the last row.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One row for all canvas-web fixes | Fewer PRs | Five unrelated changes in one review | Each thin slice ships one visible outcome |
| Order by file | Fewer context switches | Ignores user impact | Keyboard and data-access faults matter more |
| Add a row for silent undo feedback | Covers one more review finding | The review could not show the case happens | The agent found no path to it in `deleteUndo.ts` |

## Consequences

- Six more PRs, each with its own P0 to P4 run.

## Related ADRs

- ADR-0047 - related-to

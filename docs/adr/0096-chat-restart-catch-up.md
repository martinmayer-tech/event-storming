---
title: "ADR 0096: Chat restart catch-up"
summary: "The Chat catch-up lists with no after cursor, so the reset check sees a restart."
status: "superseded"
component: "canvas-web"
version: "0.24.28"
---
# ADR-0096 - Chat restart catch-up

**Feature:** 0000080-chat-restart-catch-up
**Decided by:** agent
**Date:** 2026-12-12T20:11:17Z
**Status note:** ADR-0213 supersedes this decision. The proximity SDK brings the missed messages when it rejoins.

## Context

The Chat catch-up asked for messages after the highest shown `seq` (ADR-0070). After a restart, `seq` starts at 1 again. Once the new run passed the shown `seq`, the server returned only the higher messages. None of them matched the reset check of ADR-0076, so the panel missed messages and kept the cleared rows.

## Decision

- The catch-up lists near the view centre with no `after` cursor.
- The panel merges the page with the ADR-0076 reset check, as for the first list.
- This replaces the `after` cursor of ADR-0070 for the Chat panel.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A server run id on each message | Detects every restart | Changes the chat route, the push, and every reader | Too wide for a panel defect |
| Keep `after` and list again when the cursor looks odd | Small pages | The cursor gives no sign of a restart | Cannot detect the case |

## Consequences

- After a restart, the new run's low `seq` values meet the shown rows, so the panel resets.
- A catch-up reads up to 200 messages, the server's cap.
- canvas-web moves to 0.24.28.

## Related ADRs

- ADR-0070 - amends
- ADR-0076 - related-to

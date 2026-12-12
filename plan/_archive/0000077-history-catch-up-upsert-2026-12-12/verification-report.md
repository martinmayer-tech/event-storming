---
title: "Verification Report - 0000077-history-catch-up-upsert"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000077-history-catch-up-upsert

## Started

- A scratch tsx probe rendered the real `HistoryPanel` in jsdom with a fake history route and link status.
- The route held entry 5, "Order". A push then added entry 6, "Order pl".
- During a simulated outage, the route merged later edits into entry 6, as the server does within 5 s (ADR-0023).

## Run

1. Before the change, the hunt pass ran this probe. After the catch-up, entry 6 still read "Order pl".
2. After the change, the probe printed entry 6 as "Order placed and paid", above entry 5.
3. The panel tests ran RED on the old `catchUp` and GREEN on the new one.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Outage probe and panel test | verified | Steps 1 and 2. `src/canvas-web/test/history-panel.test.tsx:400`. |
| REQ-001 AC-2 | Panel test with a newer id at an earlier time | verified | Step 3. `src/canvas-web/test/history-panel.test.tsx:412`. |

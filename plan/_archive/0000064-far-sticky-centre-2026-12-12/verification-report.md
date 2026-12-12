---
title: "Verification Report - 0000064-far-sticky-centre"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000064-far-sticky-centre

## Started

- Keycloak, the sync server, and the canvas page through the Playwright web servers.
- A scratch Playwright probe in `src/e2e/tests-verify/`, deleted after the run.
- The probe signs `alice` in and adds the hotspot "Far risk". In the edit form it types X 1e9, then saves X at the edge.
- It picks the hotspot in **Pain points** and drags from the canvas centre. A drag moves the hotspot only when the view centred on it.
- The same probe ran against the `origin/main` board-model, `CanvasPage.tsx`, and `StickyEditForm.tsx`, with X 2e9.
- The REST and MCP checks ran as tests against a real in-process sync server, as listed below.

## Run

1. New code: with X 1e9 typed, **Save** was off.
2. New code: the hotspot saved at x 100,000,000. After the Pain points pick, a drag of +50, +30 left x at 100,000,000 and set y to 30. The view had centred, and the clamp held x at the edge.
3. New code: a second pick and a drag of -50 moved x to 99,999,950.
4. The same probe at x 1,000,000 and 50,000,000 centred and moved the hotspot by the full drag.
5. Old code: **Save** stayed on at X 1e9, and the hotspot saved at x 2,000,000,000. After the pick, each drag left it at x 2,000,000,000 and y 0. The view could not centre it, so each drag panned.
6. Route test: a post at the edge answered 201. A post at y -100,000,001 and a patch to x 1e9 got 400 `invalid-sticky`. A far import got `invalid-canvas-file`, and the list held only the edge sticky.
7. MCP test: `add_sticky` and `update_sticky` showed `minimum` -1e8 and `maximum` 1e8. A far coordinate failed in the tool before any call to the sync server.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Model test and browser probe | verified | Steps 2 and 5. `board-model.test.ts:125`. |
| REQ-001 AC-2 | REST route test on a live server | verified | Step 6. `canvas-api.test.ts:448`, `schema.test.ts:323`. |
| REQ-001 AC-3 | Parser and route tests | verified | Step 6. `canvas-json.test.ts:285`. |
| REQ-002 AC-1 | Browser drag and Move mode test | verified | Steps 2 and 3. `keyboard-move.test.tsx:156`. |
| REQ-002 AC-2 | Browser probe and form tests | verified | Steps 1 and 5. `edit-move-delete.test.tsx:344` and `:360`. |
| REQ-003 AC-1 | MCP test on a live server | verified | Step 7. `sticky-tools.test.ts:134`. |

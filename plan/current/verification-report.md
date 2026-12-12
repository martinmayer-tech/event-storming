---
title: "Verification Report - 0000050-stopped-session-status"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000050-stopped-session-status

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in to a new canvas in Chromium and saw "Connected".
2. The spec made `Storage.prototype.removeItem` throw, then pressed **Sign out**. Sign-out stopped the session, then failed.
3. The spec read the status line and took a screenshot, then retried sign-out.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Link-state test and browser | verified | The status line changed to "Not syncing" once sign-out stopped the session. The late provider event case rests on `src/canvas-web/test/link-state.test.ts:279`. |
| REQ-001 AC-2 | Browser and page test | verified | The screenshot showed "Not syncing" in red beside the alert "Sign-out did not finish. Try again." The retry then reached Keycloak. |

## Observation outside the criteria

- On a stopped canvas, **Add sticky** and the other edit controls stay active. Their edits never sync. The next review weighs a row for it.

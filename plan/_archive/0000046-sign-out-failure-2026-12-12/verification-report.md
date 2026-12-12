---
title: "Verification Report - 0000046-sign-out-failure"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000046-sign-out-failure

## Started

- The Playwright web servers: the sync server on 1234 with memory storage, and the Vite page on 5173, with the local Keycloak.
- A scratch Playwright spec in `src/e2e/tests-verify/`, deleted after the run.

## Run

1. `alice` signed in to a new canvas in Chromium.
2. The spec made `Storage.prototype.removeItem` throw, so a sign-out step rejects. It then pressed **Sign out**.
3. The spec ran axe-core on the user menu and took a screenshot.
4. The spec restored `removeItem` and pressed **Sign out** again.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Browser and menu tests | verified | The menu showed the alert "Sign-out did not finish. Try again." beside an enabled **Sign out** button. |
| REQ-001 AC-2 | Browser and menu tests | verified | The retry left the canvas for Keycloak and came back to `/`. The "Signing out" state lasts too short for a browser to hold, so it rests on `src/canvas-web/test/auth.test.tsx:232`. |

axe-core found 0 serious or critical violations in the user menu with the alert showing.

## Observation outside the criteria

- After the failed sign-out, the status line still read "Connected". Sign-out had already stopped the session. Roadmap row 0000050 covers it.

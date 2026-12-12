---
title: "Verification Report - 0000067-nudge-clamped-position"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000067-nudge-clamped-position

## Started

- Keycloak, the sync server, and the canvas page through the Playwright web servers.
- A scratch Playwright probe in `src/e2e/tests-verify/`, deleted after the run.
- A Node Yjs client signed in as `alice` seeded three command stickies, as an older canvas holds them:
  - "Edge" at x 1e8
  - "Far" at x 2e8
  - "Tall" at y 2e8
- The page signed `alice` in. The probe pressed **Move**, then arrow keys, and read the live region and the document.
- The same probe ran against the `origin/main` copy of `CanvasPage.tsx`.

## Run

1. New code: ArrowRight on "Edge" left x at 100,000,000. The live region read "Command Edge at x 100000000, y 0".
2. New code: ArrowRight on "Far" left x at 200,000,000 and read x 200000000. ArrowLeft moved it to 100,000,000 and read x 100000000.
3. New code: ArrowRight on "Tall" moved x to 50 and left y at 200,000,000. The live region read "x 50, y 200000000".
4. Old code: "Edge" read x 100000010 while it stayed at 100,000,000.
5. Old code: ArrowRight on "Far" moved it left to 100,000,000 and read x 200000010.
6. Old code: ArrowRight on "Tall" snapped y to 100,000,000 and read y 200000000.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Page test and browser probe | verified | Steps 1 and 4. `src/canvas-web/test/keyboard-move.test.tsx:191`. |
| REQ-002 AC-1 | Page test and browser probe | verified | Steps 2 and 5. `src/canvas-web/test/keyboard-move.test.tsx:202`. |
| REQ-002 AC-2 | Page test and browser probe | verified | Steps 3 and 6. `src/canvas-web/test/keyboard-move.test.tsx:214`. |

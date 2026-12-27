# Verification Report - 0000167-board-chrome

## Started

- Every Vitest suite that the change touches, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent left it alone.
- The agent ran Keycloak 26.4 on port 58080, a sync server on port 51234, and the built page on port 5180.
- Ten specs ran in Chromium against that stack. Specs that call port 1234 directly, and the voice cases that need a relay, run in CI only.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1: the rail follows the phase | Vitest and Playwright | verified | board-chrome.test.tsx reads four kinds, then eight. board-chrome.spec.ts reads the Big Picture rail |
| REQ-001 AC-2: a rail press adds a sticky | Vitest and Playwright | verified | board-chrome.test.tsx checks the kind, the centre, and the focused text field. board-chrome.spec.ts writes the text |
| REQ-001 AC-3: a drop adds a sticky | Vitest and Playwright | verified | board-chrome.test.tsx checks the drag data and the drop point. board-chrome.spec.ts drops an Actor and reads its position |
| REQ-001 AC-4: a double-click adds a sticky | Vitest and Playwright | verified | board-chrome.test.tsx adds on empty board and not on a sticky. board-chrome.spec.ts reads the position |
| REQ-001 AC-5: a viewer has no tools | Vitest and Playwright | verified | board-chrome.test.tsx and board-chrome.spec.ts find the legend, no rail, and no sticky from a double-click |
| REQ-001 AC-6: side panels | Vitest and Playwright | verified | board-chrome.test.tsx stacks two panels and closes one. panel-focus.test.tsx keeps the focus rules. board-chrome.spec.ts stacks three |
| REQ-001 AC-7: zoom control | Vitest and Playwright | verified | zoom-controls.test.tsx, viewport.test.ts, and board-chrome.test.tsx. pan-zoom.spec.ts keeps the wheel and the right drag |
| REQ-001 AC-8: empty board | Vitest and Playwright | verified | board-chrome.test.tsx for an editor and a viewer. board-chrome.spec.ts opens the tutorial from it |
| REQ-001 AC-9: user menu | Vitest and Playwright | verified | board-chrome.test.tsx and canvas-page.test.tsx. json-exchange.spec.ts exports through the menu |
| REQ-001 AC-10: top bar | Vitest | verified | board-chrome.test.tsx reads each part of the bar |
| REQ-001 AC-11: read model label | Vitest | verified | board-chrome.test.tsx checks that the label clears the cut |
| REQ-002 AC-1 to AC-6: share dialog | Vitest and Playwright | verified | share-panel.test.tsx holds 40 cases. board-chrome.spec.ts invites a viewer, and access.spec.ts runs in CI |
| REQ-003 AC-1 to AC-3: checks | Vitest, Playwright, and axe-core | verified | board-chrome.spec.ts, a11y.spec.ts, and the updated specs |

## Tests

| Suite | Passed | Skipped |
|-------|--------|---------|
| canvas-web | 538 | 0 |
| e2e vitest | 158 | 0 |
| Playwright in Chromium, local stack | 22 of 26 run | 0 |

The four local Playwright failures come from this machine, not the change.

- The keyboard spec presses ArrowDown on a select. On macOS, Chromium opens the picker instead, on a bare page too.
- One shared-changes case gives two edit form round trips 1 s. Two pages with WebGL canvases slow each click check to about 230 ms here.
- The voice tutorial case needs the relay, which the local sync server lacks.

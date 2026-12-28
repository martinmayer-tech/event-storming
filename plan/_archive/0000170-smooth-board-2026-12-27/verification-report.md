# Verification Report - 0000170-smooth-board

## Started

- Every Vitest suite that the change touches, lint, and the type checks ran on the tree.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout, so the agent stopped nothing in it. Its Keycloak on port 8080 served the sign-in for the local runs.
- The agent ran its own sync servers on ports 1240 and 1241, and the built pages on ports 5180 and 5181.
- A copy of main at 2a55c9a served as the base of the paired perf runs.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 to AC-4: main-thread measures | Vitest and perf run | verified | mainThread.test.ts covers blocking time, input latency, the gate, and the remote editor. Three paired runs wrote the Main thread table |
| REQ-001 AC-5: panel shut | perf run | verified | The panel phase refuses to start with the panel open, and every run passed it |
| REQ-002 AC-1 and AC-2: patched list | Vitest | verified | smooth-board.test.tsx keeps every other sticky's object on an edit, add, and delete |
| REQ-002 AC-3: rows | Vitest, Playwright, and perf run | verified | The older list suites pass with every name kept. The panel open fell from 122.4 to 57.0 ms |
| REQ-002 AC-4 and AC-5: readout and tutorial | Vitest | verified | zoom-controls and tutorial-panel suites pass, the tutorial with a frame wait |
| REQ-003 AC-1 and AC-2: parts on first show | Vitest | verified | smooth-board.test.tsx shows a far sticky with no parts until a pan, no labels at 10%, and one shared path per kind |
| REQ-003 AC-3: lazy cull | Vitest and perf run | verified | smooth-board.test.tsx covers the reach and the zoom-in case. The paired frame time fell to 0.476 of main |
| REQ-003 AC-4 and AC-5: grid, antialias, chunks | Vitest and build | verified | board-chrome.test.tsx reads the grid transform. The build gives a 449 KB main script and a 409 KB board chunk |
| REQ-004 AC-1 and AC-2: Delete and reveal | Vitest and Playwright | verified | smooth-board.test.tsx and smooth-board.spec.ts |
| REQ-004 AC-3: axe-core | Playwright | verified | smooth-board.spec.ts finds no serious or critical violation in three states |
| REQ-004 AC-4 and AC-5: cleanup and ADR | Review | verified | The leftover config is gone. ADR-0186 holds the numbers |

## Perf numbers

| Measure | Main | This change |
|---------|------|-------------|
| Frame time | 0.2570 ms | 0.1222 ms |
| Input latency p95 | 49.7 ms | 26.9 ms |
| Blocking time | 30.0 ms | 0.0 ms |
| Stickies panel open | 122.4 ms | 57.0 ms |

## Tests

| Suite | Passed | Skipped |
|-------|--------|---------|
| canvas-web | 599 | 0 |
| e2e vitest | 169 | 0 |
| board-model | 288 | 0 |
| sync-server | 462 | 100 |
| Playwright in Chromium, local servers | 13 of 14 run | 0 |

The keyboard spec presses ArrowDown on a select. On macOS, Chromium opens the picker instead, so that case fails here only.

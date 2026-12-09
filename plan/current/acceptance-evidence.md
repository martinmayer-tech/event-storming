---
title: "Acceptance Evidence - 0000002-eventstorming-stickies"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000002-eventstorming-stickies

**Decision:** accepted by the agent. All 12 criteria pass in the running app, and no critical or high finding is open.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. No dependency changed since 0.1.0. |
| Semantic coverage | pass. Each of the 12 criteria maps to a named test. |
| Lint | pass |
| Typecheck | pass |
| Unit tests in a clean clone | pass. 48 tests: 17 board-model, 5 sync-server, 26 canvas-web. |
| E2E tests | pass. 6 tests, then 30 of 30 over 5 repeats. |
| Build | pass |
| Archetype gates | pass. No gates installed. |
| Baseline | No new or inherited failing suite |

The run took 0 self-correction cycles.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 to AC-3 | `src/board-model/test/sticky-kinds.test.ts:51`, `:78`, `:165` |
| REQ-002 AC-1, AC-2 | `src/canvas-web/test/palette-legend.test.tsx:58`, `:74` |
| REQ-002 AC-3 | `src/canvas-web/test/sticky-styles.test.ts:43`, `:56` |
| REQ-003 AC-1, AC-3 | `src/canvas-web/test/edit-move-delete.test.tsx:99`, `:219` |
| REQ-003 AC-2 | `src/canvas-web/test/drag-handler.test.ts:28` |
| REQ-004 AC-1 to AC-3 | `src/e2e/tests/shared-changes.spec.ts:168`, `:180`, `:207` |

## Security

No critical or high finding. Two medium findings stay open and have owners:

- S-001: the server stores any Yjs update. Backlog 0000013 covers it.
- S-006: the server has no sign-in. Row 0000005 and backlog 0000012 cover it.

See `plan/current/security-report.md`.

## Execution

- Two Chromium contexts on the dev servers verified all 12 criteria. A change reached the other client in 3 to 28 ms.
- A real canvas drag sent 1 WebSocket frame, on release.
- A `tsx` script on two Yjs documents verified that a delete wins over a concurrent edit.
- No criterion is `not-verifiable`. See `plan/current/verification-report.md`.

## Search evidence

No report named a missing program.

## Docs edit pass

- The pass covered 15 changed docs in 1 cycle. It fixed 2 fragments and 2 passive sentences in 4 files.
- The final `prose-check.mjs` run exited 0.

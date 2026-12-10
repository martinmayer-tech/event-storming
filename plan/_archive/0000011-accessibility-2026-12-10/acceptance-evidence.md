---
title: "Acceptance Evidence - 0000011-accessibility"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000011-accessibility

**Decision:** accepted by the agent. 15 criteria pass in the running software. One clause is not-verifiable with a reason. No critical, high, or medium security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. `@axe-core/playwright` 4.14.1 (MPL-2.0) sits on no avoid list. It is a development dependency of `src/e2e` only. |
| Semantic coverage | pass. Each of the 15 criteria maps to a test named by its criterion. |
| Lint | pass |
| Typecheck | pass in all five packages |
| Build | pass |
| Dependency audit | pass. `pnpm audit` finds no known vulnerability. |
| Tests in a clean clone with PostgreSQL, end of P2 | pass. 823 passed and 1 skipped. P3 changed docs only. |
| Browser suite | pass. 32 Playwright tests, with the two new specs. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline lists no failures. |

The run took no rework cycle.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/canvas-web/test/canvas-view-keys.test.tsx:165` and `src/e2e/tests/keyboard.spec.ts:155` |
| REQ-001 AC-2 | `src/canvas-web/test/canvas-view-keys.test.tsx:180` and `src/e2e/tests/keyboard.spec.ts:155` |
| REQ-001 AC-3 | `src/canvas-web/test/canvas-view-keys.test.tsx:154`, `:192`, `:202` |
| REQ-002 AC-1 | `src/canvas-web/test/keyboard-move.test.tsx:60`, `:86`, `:94`, `:136` |
| REQ-002 AC-2 | `src/canvas-web/test/keyboard-move.test.tsx:106`, `:124` |
| REQ-002 AC-3 | `src/canvas-web/test/keyboard-move.test.tsx:149` and `src/e2e/tests/keyboard.spec.ts:155` |
| REQ-003 AC-1 | `src/canvas-web/test/panel-focus.test.tsx:81`, `:91` |
| REQ-003 AC-2 | `src/canvas-web/test/panel-focus.test.tsx:102`, `:117`, `:132` |
| REQ-003 AC-3 | `src/canvas-web/test/panel-focus.test.tsx:145` and `src/canvas-web/test/edit-move-delete.test.tsx:258` |
| REQ-004 AC-1 | `src/canvas-web/test/sticky-styles.test.ts:101` to `:141` and `src/canvas-web/test/technology-note.test.tsx:196` |
| REQ-004 AC-2 | `src/canvas-web/test/palette-legend.test.tsx:95` |
| REQ-004 AC-3 | `src/e2e/perf/ci.perf.ts:58` |
| REQ-005 AC-1 | `src/e2e/tests/a11y.spec.ts:69` |
| REQ-005 AC-2 | `src/e2e/tests/keyboard.spec.ts:148`, `:155` |
| REQ-005 AC-3 | the CI `e2e` job, which runs `pnpm test:e2e` |

## Security

- No critical, high, or medium finding. The overall rating is low.
- S-001 (low) stays accepted. A held arrow key in move mode sends about 30 small updates a second. A later row can cap move writes at one per frame.
- Sticky text reaches the page as text. A viewer gets no **Move** control, and the server keeps a viewer read-only.
- The live region never reads a note. No key handler traps focus.
- The axe packages stay out of the app bundle and the Docker image.

## Execution

- The agent ran the sync server with Keycloak 26.4, canvas-web, and Playwright browsers, by keyboard only.
- Arrow keys on the Canvas view panned by 50 and 200 pixels with no page scroll. The zoom keys read 125%, 156%, 125%, and 100%.
- A Move nudge reached a viewer with p95 33.5 ms over 50 nudges. The target is 200 ms.
- The live region read the kind, text, and position, and no note.
- Each panel took focus on its heading and closed on Escape, with focus back on its toggle.
- The 8 kinds stayed distinct by shape at 100% and 25% zoom.
- axe-core found 0 violations at every impact level across 8 page states.
- The CI frame-time suite measured 0.3259 ms, a ratio of 0.363 against the baseline.
- A fault check broke three keyboard paths in a scratch clone. `keyboard.spec.ts` failed on each one.
- Not-verifiable: the "passes in CI" clause of REQ-005 AC-3. No CI run exists for this feature before P4 opens the PR.

## Search evidence

No report named a missing program.

## Docs edit pass

- The pass reviewed 10 changed docs over 2 cycles and made 5 edits in 4 files. It fixed 4 wrong or vague facts.
- `prose-check.mjs` exited 0 on the changed docs.

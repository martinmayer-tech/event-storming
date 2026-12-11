---
title: "Acceptance Evidence - 0000026-tutorial-engine"
summary: "Checks, security, execution, and docs evidence for the tutorial engine."
---
# Acceptance Evidence - 0000026-tutorial-engine

## Checks

| Check | Result |
|-------|--------|
| Library audit | No prefer-avoid list exists. The run adds no library. |
| Semantic coverage | 11 of 11 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm -r typecheck` exit 0 |
| Tests, clean clone | 931 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser test | `src/e2e/tests/tutorial.spec.ts`: 1 passed |
| Build | `vite build` of canvas-web succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 1. A second polite live region broke `keyboard-move.test.tsx`. The panel now writes to the page live region (`src/canvas-web/src/CanvasPage.tsx`). |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 to AC-3 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-002 AC-1 to AC-3 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-003 AC-1, AC-2 | `src/canvas-web/test/tutorial-panel.test.tsx` |
| REQ-003 AC-3 | `src/e2e/tests/tutorial.spec.ts` |
| REQ-004 AC-1 to AC-3 | `src/canvas-web/test/tutorial-progress.test.ts` |

## Security

No critical or high finding. Two low findings: S-001 leaves ids and positions in localStorage until sign-out (accepted). S-002 notes the stored value check (mitigated). See `plan/current/security-report.md`.

## Execution

- A Chromium click-through against the local app verified 11 of 13 checks in `plan/current/verification-report.md`.
- A step completed 69 ms after its canvas change, inside the 1 s target.
- A reload resumed at step 3. Sign-out left 0 tutorial keys. A viewer saw the note and a link to `/`.
- Not verifiable in a browser: REQ-001 AC-3 (timing of one check) and REQ-004 AC-2 (broken storage). Unit tests cover both.

## Search evidence

No report named a missing program.

## Docs edit pass

Changed docs: `README.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/decisions-index.md`, ADR-0037, and ADR-0038. 1 cycle. Final `prose-check.mjs` exit 0.

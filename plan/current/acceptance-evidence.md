---
title: "Acceptance Evidence - 0000027-tutorial-eventstorming"
summary: "Checks, security, execution, and docs evidence for the EventStorming session tutorial."
---
# Acceptance Evidence - 0000027-tutorial-eventstorming

## Checks

| Check | Result |
|-------|--------|
| Library audit | No prefer-avoid list exists. The run adds no library. |
| Semantic coverage | 11 of 11 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm -r typecheck` exit 0 |
| Tests, clean clone | 943 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser test | `src/e2e/tests/tutorial.spec.ts`: 2 passed |
| Build | `vite build` of canvas-web succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3 |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1, AC-2 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-001 AC-3 | `src/e2e/tests/tutorial.spec.ts` |
| REQ-002 AC-1 | `src/canvas-web/test/tutorial-panel.test.tsx` |
| REQ-002 AC-2, AC-3 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-003 AC-1, AC-2 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-004 AC-1 to AC-3 | `src/canvas-web/test/tutorial-progress.test.ts` |

## Security

No critical or high finding. Overall risk is low.

- S-001 (low): the stored snapshot records that a note exists, never its text. Accepted.
- S-002 (low): stored progress resolves only to a known step id. Mitigated.
- S-003 (informational): step text renders as React text. Mitigated.

See `plan/current/security-report.md`.

## Execution

- A Chromium click-through against the local app verified 10 of 11 criteria in `plan/current/verification-report.md`.
- Sections showed at steps 1, 9, 13, 15, and 16.
- Arranging needed two moves. People and systems needed both kinds.
- A version 1 entry at index 5 opened at step 16, "Session complete".
- The stored entry held version 2 and no note text.
- Not verifiable in a browser: REQ-004 AC-3 (a forged entry). A unit test covers it.

## Search evidence

No report named a missing program.

## Docs edit pass

Changed docs: `README.md`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/decisions-index.md`, and ADR-0039. 1 cycle. Final `prose-check.mjs` exit 0.

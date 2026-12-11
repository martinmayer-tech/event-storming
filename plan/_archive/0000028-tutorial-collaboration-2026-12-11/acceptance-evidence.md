---
title: "Acceptance Evidence - 0000028-tutorial-collaboration"
summary: "Checks, security, execution, and docs evidence for the collaboration tutorial."
---
# Acceptance Evidence - 0000028-tutorial-collaboration

## Checks

| Check | Result |
|-------|--------|
| Library audit | No prefer-avoid list exists. The run adds no library. |
| Semantic coverage | 11 of 11 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm -r typecheck` exit 0 |
| Tests, clean clone | 956 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser test | `src/e2e/tests/tutorial.spec.ts`: 3 passed |
| Build | `vite build` of canvas-web succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3 |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-001 AC-2, AC-3 | `src/canvas-web/test/tutorial-panel.test.tsx` |
| REQ-002 AC-1 to AC-3 | `src/canvas-web/test/share-panel.test.tsx` |
| REQ-003 AC-1, AC-2 | `src/canvas-web/test/tutorial-panel.test.tsx` and `src/e2e/tests/tutorial.spec.ts` |
| REQ-004 AC-1, AC-2 | `src/canvas-web/test/history-panel.test.tsx` |

## Security

No critical or high finding. Overall risk is low.

- S-001 (low): an invite event carries no email. Mitigated.
- S-002 (informational): events come from a fixed union. Mitigated.
- S-003 (informational): the server keeps the owner check on invites. Mitigated.

See `plan/current/security-report.md`.

## Execution

- A Chromium click-through with `alice` and `bob` verified 10 of 11 criteria in `plan/current/verification-report.md`.
- An invite completed the share step in 68 ms. Adding an agent did not.
- The presence step completed 2 ms after bob's page connected, and reopened when bob left.
- Opening **History** completed the history step. A reload cleared the events.
- A stored finish entry from 0000027 opened at step 20 of 20.
- Not verifiable in a browser: REQ-002 AC-2 (a forced server refusal). A unit test covers it.

## Search evidence

No report named a missing program.

## Docs edit pass

Changed docs: `README.md`, ADR-0040, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, and `docs/decisions-index.md`. 1 cycle. Final `prose-check.mjs` exit 0.

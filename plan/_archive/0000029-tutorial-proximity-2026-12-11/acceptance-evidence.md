---
title: "Acceptance Evidence - 0000029-tutorial-proximity"
summary: "Checks, security, execution, and docs evidence for the proximity chat and voice tutorial."
---
# Acceptance Evidence - 0000029-tutorial-proximity

## Checks

| Check | Result |
|-------|--------|
| Library audit | No prefer-avoid list exists. The run adds no library. |
| Semantic coverage | 6 of 6 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm -r typecheck` exit 0 |
| Tests, clean clone | 962 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser test | `src/e2e/tests/tutorial.spec.ts`: 4 passed |
| Build | `vite build` of canvas-web succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3 |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1, AC-2 | `src/canvas-web/test/tutorial.test.ts` |
| REQ-002 AC-1, AC-2 | `src/canvas-web/test/chat-panel.test.tsx` and `src/e2e/tests/tutorial.spec.ts` |
| REQ-003 AC-1, AC-2 | `src/canvas-web/test/voice-manager.test.ts` and `src/e2e/tests/tutorial.spec.ts` |

## Security

No critical or high finding. Overall risk is low.

- S-001 (low): a chat event carries no message text. Mitigated.
- S-002 (low): the tutorial reads voice state and never opens the microphone. Mitigated.
- S-003 (informational): the tutorial spec runs Chromium with fake media flags. Accepted.

See `plan/current/security-report.md`.

## Execution

- A Chromium click-through verified 6 of 6 criteria in `plan/current/verification-report.md`.
- A chat message completed its step in 81 ms, and bob, near the learner, saw it.
- A blank message showed an alert and left the step open.
- Joining voice with fake media completed its step 3 ms after **Leave voice** showed.
- With no microphone grant, the panel showed "Microphone blocked", and the step stayed open.

## Search evidence

No report named a missing program.

## Docs edit pass

Changed docs: `README.md`, ADR-0041, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, and `docs/decisions-index.md`. 1 cycle. Final `prose-check.mjs` exit 0.

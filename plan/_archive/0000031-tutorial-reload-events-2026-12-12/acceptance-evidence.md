---
title: "Acceptance Evidence - 0000031-tutorial-reload-events"
summary: "Checks, security, execution, and docs evidence for tutorial actions that survive a reload."
---
# Acceptance Evidence - 0000031-tutorial-reload-events

## Checks

| Check | Result |
|-------|--------|
| Library audit | The TypeScript prefer-avoid list names no installed library. The run adds no library. |
| Semantic coverage | 6 of 6 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm typecheck` exit 0 |
| Tests, clean clone | 977 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser tests | `pnpm test:e2e`: 39 passed |
| Build | `pnpm build` succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3 |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/canvas-web/test/tutorial-progress.test.ts`, describe `0000031 tutorial actions in saved progress` |
| REQ-001 AC-2 | `src/canvas-web/test/tutorial-panel.test.tsx`, describe `0000031 req-001-saved-step-actions` |
| REQ-001 AC-3 | `src/e2e/tests/tutorial.spec.ts`, test `req-001-saved-step-actions AC-3` |
| REQ-002 AC-1, AC-2, AC-3 | `src/canvas-web/test/tutorial-progress.test.ts` |

## Security

- No critical, high, or medium finding. Overall risk: low. See `security-report.md`.
- The loader keeps known event names only, at `src/canvas-web/src/tutorialProgress.ts:75`.

## Execution

- Chromium ran against the local sync server, Vite page, and Keycloak.
- The stored entry held version 3 with `events: ["chat-sent"]` and no message text.
- After a reload, the chat step showed "Step complete" 234 ms after the **Tutorial** click.
- **Next** saved `events: []`. A version 2 entry loaded at its step with "Not done yet".
- `not-verifiable` in a browser: REQ-002 AC-2, because no build that writes version 1 exists to run. The unit test covers it.

## Search evidence

- No report named a missing program.

## Docs edit pass

- Changed docs: `README.md`, ADR-0044, `docs/decisions-index.md`, the architecture overview, component registry, and dependency graph, and the canvas-web and e2e contracts and coverage docs.
- 1 cycle with 7 edits. `prose-check.mjs check` exit 0.

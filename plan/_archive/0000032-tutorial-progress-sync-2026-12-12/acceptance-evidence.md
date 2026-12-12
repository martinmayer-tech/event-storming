---
title: "Acceptance Evidence - 0000032-tutorial-progress-sync"
summary: "Checks, security, execution, and docs evidence for tutorial progress on the sync server."
---
# Acceptance Evidence - 0000032-tutorial-progress-sync

## Checks

| Check | Result |
|-------|--------|
| Library audit | The TypeScript prefer-avoid list names no installed library. The run adds no library. |
| Semantic coverage | 8 of 8 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm typecheck` exit 0 |
| Tests, clean clone | 1007 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser tests | `pnpm test:e2e`: 40 passed |
| Build | `pnpm build` succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3 |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1, AC-2 | `src/canvas-web/test/tutorial-progress-sync.test.ts`, describe `REQ-001 pull and push` |
| REQ-001 AC-3 | `src/e2e/tests/tutorial.spec.ts`, test `req-001-server-progress AC-3` |
| REQ-002 AC-1, AC-2 | `src/sync-server/test/tutorial-progress-api.test.ts` |
| REQ-002 AC-3 | `src/sync-server/test/tutorial-progress-store.test.ts`, describe `req-002 AC-3 postgres store` |
| REQ-003 AC-1, AC-2 | `src/canvas-web/test/tutorial-progress-sync.test.ts`, describe `REQ-003 local fallback` |

## Security

- No critical or high finding. Overall risk: low. See `security-report.md`.
- S-003, medium: no per-person rate limit on `PUT`. One row per person and canvas and a 256 KiB cap bound it. Accepted.

## Execution

- Chromium ran against the local sync server, Vite page, and Keycloak.
- Context A reached the history step. 19 `PUT` calls answered 204, and `GET` returned `stepId: "history"` with `events: ["history-opened"]`.
- A fresh context opened at "Read the history" with "Step complete" 8 ms after the **Tutorial** click.
- A non-member got 403. A version 2 record and a 300 KiB body got 400 `invalid-body` and 400 `body-too-large`.
- With every progress call answered 500, a fresh context worked from the welcome step and saved to localStorage.
- `not-verifiable` in a browser: REQ-003 AC-1, the 2 s limit. The unit test with fake timers covers it.

## Search evidence

- No report named a missing program.

## Docs edit pass

- Changed docs: `README.md`, ADR-0045, migration proposal M-008, and six files under `docs/`.
- The contracts and coverage docs of the three components changed too.
- 1 cycle with 5 edits. `prose-check.mjs check` exit 0.

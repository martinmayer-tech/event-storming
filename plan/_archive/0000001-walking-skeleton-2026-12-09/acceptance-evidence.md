---
title: "Acceptance Evidence - 0000001-walking-skeleton"
summary: "Checks, security findings, and execution evidence for the walking skeleton."
---
# Acceptance Evidence - 0000001-walking-skeleton

## Checks

| Check | Result |
|-------|--------|
| Library audit (TypeScript prefer-avoid list) | No avoided library installed |
| Requirement coverage | 5 of 5 requirements have tests named by requirement id. Every criterion has a covering test. |
| Lint (`pnpm lint`) | Pass |
| Type checks (`pnpm typecheck`) | Pass |
| Unit and integration tests in a clean clone | 15 passed, 0 failed |
| End-to-end test (`pnpm test:e2e`) | 1 passed, 0 failed |
| Build (`vite build`, `docker compose build`) | Pass |
| Archetype gates | None installed |
| Baseline | No inherited failures. The base had no suite. |
| Self-correction cycles | 0 |

## Coverage

| Requirement | Test |
|-------------|------|
| REQ-001 | `src/board-model/test/board-model.test.ts` (6 cases) |
| REQ-002 | `src/sync-server/test/sync-server.test.ts` (5 cases) |
| REQ-003 | `src/canvas-web/test/canvas-page.test.tsx` (4 cases) |
| REQ-004 | `src/e2e/tests/two-clients.spec.ts` (1 case, 2 steps) |
| REQ-005 | `.github/workflows/ci.yml` jobs `checks`, `e2e`, and `compose` |

## Security

- No critical or high finding is open.
- Open medium findings: S-002 WebSocket origin (backlog 0000012) and S-003 server-side validation (backlog 0000013).
- S-001 missing auth: Compose binds ports to 127.0.0.1 (`docker-compose.yml:7`).
- `pnpm audit` reports no known vulnerabilities.

## Execution evidence

- Runs against the Compose stack verified 12 of 13 criteria. See `plan/current/verification-report.md`.
- A sticky reached a second browser in 704 ms. The target is 1 s.
- REQ-005 AC-2 is not-verifiable until the pull request runs CI.

## Search evidence

No report named a missing program.

## Docs edit pass

- Changed docs: README, 4 ADRs, 5 living docs, and the change record.
- 1 cycle. `prose-check.mjs` exited 0.

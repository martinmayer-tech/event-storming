---
title: "Acceptance Evidence - 0000004-persistence-export"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000004-persistence-export

**Decision:** accepted by the agent. All 11 criteria pass in the running app. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. `pg` alone for raw queries matches the database prefer list. |
| Semantic coverage | pass. Each of the 11 criteria maps to a named test. |
| Lint | pass |
| Typecheck | pass |
| Tests in a clean clone with PostgreSQL | pass. 146 Vitest cases, none skipped, before the S-001 fix. |
| Full suite after the S-001 fix | pass. 148 Vitest cases and 11 Playwright cases. |
| `pnpm audit --audit-level high` | pass. No known vulnerabilities. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new or inherited failing suite |
| CI on PR #5 | pass. Every job, including the storage tests on `postgres:16` and the Compose restart check. |
| Performance gate | pass. Frame time ratio 0.755, sync latency ratio 0.498. |

The run took 1 rework cycle: REQ-004 import batches for S-001.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/sync-server/test/storage.test.ts:113` |
| REQ-001 AC-2 | `src/sync-server/test/storage.test.ts:149` |
| REQ-001 AC-3 | `src/sync-server/test/storage.test.ts:90`, `:164`, and `src/sync-server/test/main.test.ts` |
| REQ-002 AC-1, AC-2 | `src/sync-server/test/storage.test.ts:183`, `:196` |
| REQ-003 AC-1 to AC-3 | `src/board-model/test/canvas-json.test.ts:63`, `:85`, `:98`, and `src/canvas-web/test/canvas-json-controls.test.tsx:46` |
| REQ-004 AC-1 to AC-3 | `src/board-model/test/canvas-json.test.ts:328`, `:344`, `src/canvas-web/test/canvas-json-controls.test.tsx:79`, and `src/e2e/tests/json-exchange.spec.ts:62` |
| REQ-004 large file | `src/sync-server/test/import-sync.test.ts:29` |

## Security

- No critical or high finding.
- S-001 (medium) no longer holds. Import writes batches of 250 stickies, and 10,000 stickies reach a second client.
- S-002 (medium) stays open. The server has no authentication, update validation, or canvas limit. Row 0000005 and backlog 0000013 own it. The port binds to loopback.
- S-003 (medium) stays partly open. Compose falls back to a local default password, and PostgreSQL publishes no port.
- S-004 to S-011 are low. The security report lists each one with its location.

## Execution

- The agent ran the sync server against PostgreSQL 16 and the web page in Chromium. Docker builds cannot reach npm in this session, so CI ran the Compose stack.
- 2,001 stickies survived a SIGTERM restart. A change reached the database in 231 ms to 544 ms.
- A refused database and a missing `DATABASE_URL` each exit 1 with `storage-unavailable` and no connection string.
- Export, import, a repeat import, and 11 invalid files behave as the criteria state, with two clients.
- No criterion is not-verifiable.

## Docs edit pass

- 25 changed docs, 1 cycle, 1 fix.
- `prose-check.mjs` exit code 0. `docs-check.mjs` exit code 0.

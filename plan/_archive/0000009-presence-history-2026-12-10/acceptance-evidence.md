---
title: "Acceptance Evidence - 0000009-presence-history"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000009-presence-history

**Decision:** accepted by the agent. 15 criteria pass in the running software. One clause is not-verifiable with a reason. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. The run adds no library and changes no lockfile. |
| Semantic coverage | pass. Each of the 15 criteria maps to a test named by its criterion. |
| Lint | pass |
| Typecheck | pass in all five packages |
| Build | pass. The sync server and the MCP bin run the TypeScript source through `tsx`. |
| Tests in a clean clone with PostgreSQL, end of P2 | pass. 705 passed and 1 skipped. |
| Tests in a clean clone with PostgreSQL, after the P3 fix | pass. 707 passed and 1 skipped. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline lists no failures. |

The run took 1 rework cycle, which covered REQ-001, REQ-002, and REQ-004. It fixed security findings S-001, S-002, and S-004.

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/sync-server/test/presence.test.ts:25`, `:29`, `:35`, `:279`, `:294` and `src/canvas-web/test/presence-list.test.tsx:59` |
| REQ-001 AC-2 | `src/sync-server/test/presence.test.ts:49`, `:67`, `:303`, `:324`, `:335` and `src/canvas-web/test/presence-list.test.tsx:68`, `:131`, `:149` |
| REQ-001 AC-3 | `src/sync-server/test/presence.test.ts:86`, `:112`, `:129`, `:355`, `:366` |
| REQ-002 AC-1 | `src/canvas-web/test/history-panel.test.tsx:96` and `src/e2e/tests/presence-history.spec.ts:57` |
| REQ-002 AC-2 | `src/canvas-web/test/history-panel.test.tsx:111`, `:133`, `:175`, `:197` |
| REQ-002 AC-3 | `src/e2e/tests/presence-history.spec.ts:57` |
| REQ-003 AC-1 | `src/sync-server/test/history.test.ts:71` to `:144` and `src/sync-server/test/history-wiring.test.ts:106`, `:122` |
| REQ-003 AC-2 | `src/sync-server/test/history.test.ts:152` to `:211` and `src/sync-server/test/history-store.test.ts:100` |
| REQ-003 AC-3 | `src/sync-server/test/history.test.ts:240`, `:260`, `src/sync-server/test/history-store.test.ts:124`, and `src/sync-server/test/history-wiring.test.ts:194` |
| REQ-004 AC-1 | `src/sync-server/test/presence-history-api.test.ts:113` |
| REQ-004 AC-2 | `src/sync-server/test/presence-history-api.test.ts:131` |
| REQ-004 AC-3 | `src/sync-server/test/presence-history-api.test.ts:180` |
| REQ-005 AC-1 | `src/agent-mcp/test/activity-tools.test.ts:145` |
| REQ-005 AC-2 | `src/agent-mcp/test/activity-tools.test.ts:164` |
| REQ-005 AC-3 | `src/agent-mcp/test/activity-tools.test.ts:212` |

## Security

- No critical or high finding. The overall rating is medium.
- P3 fixed S-001 (medium). The browser now counts name and excerpt limits in code points, as the server does.
- P3 fixed S-002 (medium). A `preferred_username` that holds `@` now counts as absent, so no email shows.
- P3 fixed S-004 (low). A `before` value above the bigint maximum now gets `400 invalid-query`.
- S-003 (medium) stays open. The history write queue has no bound under drag load or a large import. The build report offers a backlog entry.
- The other low findings stay open:
  - S-005: a revoked REST agent stays present for up to 60 s.
  - S-006: presence pushes have no debounce.
  - S-007: subjects and token ids reach every member, as in 0.7.0.
  - S-008: names and excerpts reach MCP agents as untrusted data.

## Execution

- The agent ran the sync server against PostgreSQL 16 and Keycloak 26.4, with canvas-web, the MCP bin, and a Playwright browser.
- Presence joins reached the browser with p95 11.47 ms over 50 samples. Leaves took p95 7.89 ms.
- A history entry reached the browser with p95 228.92 ms over 40 samples.
- A REST caller stayed present for 60.1 s after one call, and 90.1 s with a second call at 30 s.
- 10,005 inserts left exactly 10,000 rows. A restart returned the same history page byte for byte.
- A failed history write logged its code, and the edit still reached every client.
- No email appeared in any push, route, page, MCP result, or server log.
- Not-verifiable: the "Person 01234567" fallback of REQ-001 AC-1. Every Keycloak test user carries `preferred_username`. Unit tests cover the rule.
- Observation: the server writes history after the `201` answer. A read straight after a write missed the entry in 17 of 30 trials, and found it within 7.6 ms.

## Search evidence

No report named a missing program.

## Docs edit pass

- The pass reviewed the changed docs in 1 cycle and made 13 edits in 9 files. It fixed 2 wrong facts.
- `prose-check.mjs` exited 0 on the changed docs. The P3 fix docs also pass.

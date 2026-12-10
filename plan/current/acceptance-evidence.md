---
title: "Acceptance Evidence - 0000007-agent-api"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000007-agent-api

**Decision:** accepted by the agent. All 12 criteria pass in the running app. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. `ws` 8.23.2 is the standard Node WebSocket library. No avoided library is installed. |
| Semantic coverage | pass. Each of the 12 criteria maps to a test named by its criterion. |
| Lint | pass |
| Typecheck | pass |
| Build | pass |
| Tests in a clean clone with PostgreSQL | pass. 576 passed and 1 skipped before the P3 fix. |
| Tests after the P3 fix | pass. board-model 197, sync-server 209 with 1 skipped, canvas-web 136. The offline, agents, and access browser specs pass 15 of 15. |
| `pnpm audit` | pass. No known vulnerabilities. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline lists no failures. |

The run took 1 rework cycle, on REQ-004. The update check now refuses updates that wait on a missing change and sticky fields outside the schema (security findings S-001, S-002, S-005).

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/sync-server/test/agent-api.test.ts:170` to `:311`, `:536`, `src/canvas-web/test/share-panel.test.tsx:105` to `:135`, `:229`, and `src/e2e/tests/agents.spec.ts:165` |
| REQ-001 AC-2 | `src/sync-server/test/agent-api.test.ts:323` to `:383`, `src/canvas-web/test/share-panel.test.tsx:144`, `:278`, `:291`, and `src/e2e/tests/agents.spec.ts:215` |
| REQ-001 AC-3 | `src/sync-server/test/agent-api.test.ts:402` to `:460`, `:557`, and `src/e2e/tests/agents.spec.ts:193` |
| REQ-002 AC-1 | `src/sync-server/test/canvas-api.test.ts:201`, `:265`, `:285`, `:447`, `:502`, `:534`, `:666`, `:778`, and `src/e2e/tests/agents.spec.ts:165` |
| REQ-002 AC-2 | `src/sync-server/test/canvas-api.test.ts:318`, `:361`, `:391`, `:459`, `:486` |
| REQ-002 AC-3 | `src/sync-server/test/canvas-api.test.ts:549`, `:598`, `:610`, `:643` |
| REQ-003 AC-1 | `src/sync-server/test/events.test.ts:224`, `:236` |
| REQ-003 AC-2 | `src/sync-server/test/events.test.ts:262`, `:314`, `:338` |
| REQ-003 AC-3 | `src/sync-server/test/events.test.ts:381`, `:411`, `:422`, `:451` |
| REQ-004 AC-1 | `src/sync-server/test/update-check.test.ts:215`, `:224`, `:261`, `:287`, `:398`, and `src/board-model/test/schema.test.ts:52` onwards, including `:75` |
| REQ-004 AC-2 | `src/canvas-web/test/link-state.test.ts:284`, `:291`, `src/canvas-web/test/canvas-page.test.tsx:311`, `src/canvas-web/test/sync-link.test.ts:127`, and `src/e2e/tests/agents.spec.ts:229` |
| REQ-004 AC-3 | `src/sync-server/test/update-check.test.ts:322`, `:405` |

## Security

- No critical or high finding. The overall rating is medium.
- P3 fixed three medium findings:
  - S-001: updates that wait on a missing change passed the check.
  - S-002: a refusal could drop pending content from the shadow.
  - S-005: extra sticky fields passed the check.
- S-003 (medium) stays open for production. Event streams have no per-caller cap and no send backpressure.
- S-004 (medium) stays accepted under R-005. Each refusal rebuilds the shadow.
- S-006 to S-013 are low and stay open. Examples are concurrent imports, revocation across instances, and the missing `Cache-Control: no-store` header.
- S-014 onwards are informational. The security report lists each one with its location.

## Execution

- The agent ran the sync server against PostgreSQL 16 and Keycloak 26.4, and canvas-web under Vite in Chromium.
- The owner issued a token in the Share panel. The secret held 47 characters, and the stored row held only its SHA-256 hash.
- The 21st token got `409 token-limit`. An editor got `403 not-owner` and an agent got `403 human-only`.
- A panel revoke closed the stream with 4401 in 35.7 ms and the Yjs socket in 34.9 ms. The next REST call got `401 invalid-token`, also after a restart.
- An agent ran list, create, read, patch, and delete. REST to Yjs p95 was 6.85 ms over 100 writes.
- A viewer got `403 read-only`. A 600-character text got `400 invalid-sticky`.
- An import gave `{"imported": 2, "skipped": 1}`. All `/api/v1` routes appear in `openapi.yaml` and `docs/agent-api.md`.
- A stream sent a snapshot equal to `GET stickies`, then each change in order with its actor. Change p95 was 5.8 ms for REST and 0.85 ms for Yjs.
- 9 forged updates and 1 offline SyncStep2 each got the `invalid-update` close. The stored state stayed unchanged.
- The browser showed the reload prompt 26 ms after a forged frame and sent 0 frames in the next 6 s.
- A 2,000-sticky canvas with a stored 600-character sticky loaded, and 200 updates applied.
- No criterion is not-verifiable.

## Search evidence

No report named a missing program.

## Docs edit pass

- The pass reviewed 38 changed docs in 2 cycles and made 15 edits in 5 files. It fixed 7 wrong facts.
- `prose-check.mjs` exited 0 on the changed docs. The P3 fix docs also pass.

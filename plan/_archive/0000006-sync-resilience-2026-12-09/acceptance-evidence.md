---
title: "Acceptance Evidence - 0000006-sync-resilience"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000006-sync-resilience

**Decision:** accepted by the agent. All 12 criteria pass in the running app. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. `y-indexeddb` 9.0.12 is the Yjs project's own IndexedDB provider. No avoided library is installed. |
| Semantic coverage | pass. Each of the 12 criteria maps to a test named by its requirement. |
| Lint | pass |
| Typecheck | pass |
| Build | pass |
| Tests in a clean clone with PostgreSQL | pass. 420 of 420 before the P3 fix. |
| Tests after the P3 fix | pass. canvas-web 119 of 119. The offline and access browser specs pass 11 of 11. |
| `pnpm audit` | pass. No known vulnerabilities. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline lists no failures. |

The run took 1 rework cycle, on REQ-002. Sign-out now stops the sync session before it clears local copies (security finding S-002).

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/sync-server/test/offline.test.ts:184` and `src/e2e/tests/offline.spec.ts:167` |
| REQ-001 AC-2 | `src/sync-server/src/auth.ts` cases at `src/sync-server/test/auth.test.ts:65`, `:73`, `src/sync-server/test/offline.test.ts:259`, `:314`, and `src/canvas-web/test/link-state.test.ts:199` to `:236` |
| REQ-001 AC-3 | `src/canvas-web/test/link-state.test.ts:99` to `:176`, `src/canvas-web/test/sync-link.test.ts:55`, `:79`, `:99`, and `src/e2e/tests/offline.spec.ts:167`, `:229` |
| REQ-002 AC-1 | `src/canvas-web/test/local-store.test.ts:138`, `:147`, and `src/e2e/tests/offline.spec.ts:243` |
| REQ-002 AC-2 | `src/canvas-web/test/local-store.test.ts:180` to `:208`, and `src/e2e/tests/offline.spec.ts:266` |
| REQ-002 AC-3 | `src/canvas-web/test/local-store.test.ts:215` onwards, including the sign-out order test, and `src/e2e/tests/offline.spec.ts:285` |
| REQ-003 AC-1, AC-2 | `src/e2e/perf/scaleLatency.test.ts:204` |
| REQ-003 AC-3 | `src/e2e/perf/scaleLatency.test.ts:168`, `:177`, and `src/e2e/perf/ci.perf.ts:117` |
| REQ-004 AC-1 to AC-3 | `src/board-model/test/convergence.test.ts:154` (100 seeds, 5 documents, 1,000 operations each) |

## Security

- No critical or high finding. The overall rating is medium.
- S-001 (medium) stays open. Each local copy holds canvas content in clear text on the device. R-003 accepts it.
- S-002 (low) no longer holds. Sign-out stops the session first, so a late first sync cannot write a new copy.
- S-003 to S-006 are low and stay open for production: the clearing fallback, stale copies after role loss, reconnect load, and key set outages.
- S-007 onwards are informational. The security report lists each one with its location.

## Execution

- The agent ran the sync server against PostgreSQL 16 and Keycloak 26.4, and canvas-web under Vite in Chromium.
- Two pages edited through a cut link and showed the same 4 stickies about 2.3 s after it returned.
- A token 24 s past expiry renewed on reconnect. The first socket frame left 2 ms after the token request answered.
- The link state went from Connected to Reconnecting to Offline, then back to Connected 48 ms after the `online` event.
- An offline reload kept an unsynced sticky. Another user saw it 720 ms after the link returned.
- Offline loads gave edit controls to an editor and a read-only view to a viewer and to a copy with no role.
- After a `forbidden` refusal only that canvas's copy went. After sign-out IndexedDB held no copy.
- Three latency runs at 20 clients and 50 ms per hop gave p95 between 106.6 and 125.2 ms in both modes.
- The latency gate passed 199.9 ms and failed 200 ms. A seeded run that skipped the final exchange failed and named seed 37.
- No criterion is not-verifiable.

One deviation came out of verification. The unsynced count covers edits made since the page loaded. Edits that a reload restores from the local copy still sync but do not count. REQ-001, ADR-0016, the glossary, and the README now state this.

## Docs edit pass

- 35 changed docs, 1 cycle, 5 fixes.
- `prose-check.mjs` exit code 0.

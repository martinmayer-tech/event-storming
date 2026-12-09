# Execution Plan - Sync resilience

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-edit-through-outage.md](requirements/req-001-edit-through-outage.md) | Edits made during an outage reach every client after the link returns, and an expired token renews |
| [req-002-local-copy.md](requirements/req-002-local-copy.md) | Unsynced edits survive a reload in a local copy per subject and canvas |
| [req-003-latency-at-scale.md](requirements/req-003-latency-at-scale.md) | 20 clients see each change within 200 ms at p95 with 50 ms of delay on each hop |
| [req-004-convergence-proof.md](requirements/req-004-convergence-proof.md) | A seeded test proves that every copy converges under drops, duplicates, and reordering |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Sync latency for 20 clients with 50 ms of delay on each hop, senders taking turns | p95 below 200 ms over 200 samples or more | 20-client latency step in the Performance job |
| NFR-002 | Performance | Sync latency for 20 clients in burst mode | p95 below 200 ms over 200 samples or more | 20-client latency step in the Performance job |
| NFR-003 | Performance | Existing two-client sync latency gate | 110% of the baseline or less | Performance gate in CI, unchanged |
| NFR-004 | Availability | Delay from the link's return to equal copies on every client | 10 s or less | Offline integration test and offline browser test |
| NFR-005 | Availability | Reconnect backoff cap and dead-link timeout | 5 s cap and 10 s timeout | Unit test on the provider settings |
| NFR-006 | Reliability | Lost or duplicated stickies after the seeded convergence test | 0 over 100 fixed seeds | Convergence test in the existing Vitest job |
| NFR-007 | Reliability | Run time of the 100 fixed seeds | 120 s or less, from about 0.6 s a seed in the spike | Vitest duration in the existing Vitest job |
| NFR-008 | Security | Expired tokens that the WebSocket path accepts | 0 | Integration test with a token that expired 1 s ago |
| NFR-009 | Security | Local copies left after sign-out or a `forbidden` refusal | 0 | Unit test and browser test |
| NFR-010 | Security | Edits from a local copy whose last known role is viewer or unknown | 0 | Unit test on the role gate |

## API Summary

No API change. The REST routes in `src/sync-server/docs/openapi.yaml` stay as they are. The WebSocket keeps the Hocuspocus protocol and its refusal reasons. The server now refuses an expired token at once with the existing `invalid-token` reason. It no longer accepts the token within the 30 s clock tolerance and then closes with `token-expired`.

| Method | Path | Caller | Change |
|--------|------|--------|--------|
| WebSocket | `/` | any member | An expired token gets `invalid-token` at once |

## Data Model Summary

No schema change and no migration. sync-server keeps ownership of the canvas documents in PostgreSQL. canvas-web owns the local copies in the browser.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas document | sync-server | `canvas_id`, Yjs state | Unchanged |
| Local copy | canvas-web | IndexedDB database `es-canvas:{subject}:{canvasId}`, holding Yjs updates through y-indexeddb | Mirrors one canvas document for one subject |
| Last known role | canvas-web | Role, stored in the same database as the local copy | One per local copy. Cleared with it. |

## Component Interactions

```mermaid
flowchart LR
    W[canvas-web] -->|silent renewal before reconnect| K[Keycloak]
    W -->|WebSocket with a fresh token| S[sync-server]
    W -->|Yjs updates| I[(IndexedDB local copy)]
    S -->|refuse expired token: invalid-token| W
    S -->|SQL through pg| P[(PostgreSQL)]
    E[e2e 20 Node clients] -->|through the delay proxy| D[delay proxy]
    D -->|WebSocket| S
    B[board-model convergence test] -->|in-memory Yjs documents| B
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `ConnectionStatus` swaps `disconnected` for `reconnecting` and `offline`. `CanvasSession` gains the unsynced change count. | `src/canvas-web/test/canvas-page.test.tsx:29`, `src/canvas-web/test/palette-legend.test.tsx:36`, `src/canvas-web/test/zoom-controls.test.tsx:41`, `src/canvas-web/test/edit-move-delete.test.tsx:32` build fake sessions with a status | U2 |
| Public interface change: `AuthSession.getAccessToken` renews an expired token and returns a promise | `src/canvas-web/test/auth.test.tsx:59` and `:85` call `getAccessToken()` and expect a string | U2 |
| Public interface change: `session.ts` keeps `accessFromScope` and `accessFromFailure` | `src/canvas-web/test/session-access.test.ts` imports both. The reasons stay, so the file passes unchanged. | U2 |
| Public interface change: the server refuses an expired token at once, with no clock tolerance on `exp` | `src/sync-server/test/auth.test.ts:54` names the 30 s clock tolerance. `src/sync-server/test/sync-server.test.ts:176` and `:184` refuse expired tokens. `src/sync-server/test/sync-server.test.ts:197` closes a live token at expiry and stays valid. | U1 |
| Public interface change: the shared verifier also serves the REST path | `src/sync-server/test/api.test.ts:294` signs a token 120 s past expiry. It stays refused, so the file passes unchanged. | U1 |
| Output change: the status line shows Reconnecting or Offline in place of Disconnected | `src/canvas-web/test/canvas-page.test.tsx:100` expects `Disconnected` | U2 |
| Output change: the connected label must stay exactly `Connected`, with the unsynced count in its own element | `src/e2e/tests/access.spec.ts:52`, `src/e2e/tests/json-exchange.spec.ts:28`, `src/e2e/tests/pan-zoom.spec.ts:19`, `src/e2e/tests/shared-changes.spec.ts:77`, `src/e2e/tests/two-clients.spec.ts:43`, `src/e2e/perf/scenario.ts:40` wait for exact text. They pass unchanged. | U2 |
| Workflow job edit: the Performance gate job in `.github/workflows/ci.yml` runs the 20-client latency step | none found in the test folders. `src/e2e/perf/ci.perf.ts:31` names `pnpm perf:ci` in an error message only. | U5 |
| New test file: `src/sync-server/test/offline.test.ts` | Picked up by `src/sync-server/vitest.config.ts` (`test/**/*.test.ts`, files one at a time) | U6 |
| New test file: `src/canvas-web/test/link-state.test.ts`, `src/canvas-web/test/local-store.test.ts` | Picked up by `src/canvas-web/vite.config.ts` (`test/**/*.test.ts`) | U2, U3 |
| New test file: `src/board-model/test/convergence.test.ts` | Picked up by `src/board-model/vitest.config.ts` (`test/**/*.test.ts`) | U4 |
| New test file: `src/e2e/perf/scaleLatency.test.ts` | Picked up by `src/e2e/vitest.config.ts` (`perf/**/*.test.ts`) | U5 |
| New test file: `src/e2e/tests/offline.spec.ts` | Picked up by `src/e2e/playwright.config.ts` (`testDir: "tests"`) | U7 |

The run has no path moves, schema changes, diff readers, or hook changes. It triggers none of those causes.

## Branch-point reads

Base branch `origin/main` at `d006896`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/auth.ts` | d006896 | U1 |
| `src/sync-server/src/index.ts` | d006896 | U1 |
| `src/sync-server/test/auth.test.ts` | d006896 | U1 |
| `src/sync-server/test/sync-server.test.ts` | d006896 | U1 |
| `src/canvas-web/src/session.ts` | d006896 | U2, U3 |
| `src/canvas-web/src/auth.ts` | d006896 | U2 |
| `src/canvas-web/src/oidcClient.ts` | d006896 | U2 |
| `src/canvas-web/src/CanvasPage.tsx` | d006896 | U2 |
| `src/canvas-web/src/main.tsx` | d006896 | U2, U3 |
| `src/canvas-web/src/styles.css` | d006896 | U2 |
| `src/canvas-web/test/link-state.test.ts` | new | U2 |
| `src/canvas-web/test/session-access.test.ts` | d006896 | U2 |
| `src/canvas-web/test/auth.test.tsx` | d006896 | U2 |
| `src/canvas-web/test/canvas-page.test.tsx` | d006896 | U2 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | d006896 | U2 |
| `src/canvas-web/test/palette-legend.test.tsx` | d006896 | U2 |
| `src/canvas-web/test/zoom-controls.test.tsx` | d006896 | U2 |
| `src/board-model/test/convergence.test.ts` | new | U4 |
| `src/e2e/perf/delayProxy.ts` | new | U5 |
| `src/e2e/perf/scaleLatency.ts` | new | U5 |
| `src/e2e/perf/scaleLatency.test.ts` | new | U5 |
| `src/e2e/perf/ci.perf.ts` | d006896 | U5 |
| `.github/workflows/ci.yml` | d006896 | U5 |
| `src/canvas-web/src/localStore.ts` | new | U3 |
| `src/canvas-web/test/local-store.test.ts` | new | U3 |
| `src/canvas-web/package.json` | d006896 | U3 |
| `pnpm-lock.yaml` | d006896 | U3 |
| `src/sync-server/test/offline.test.ts` | new | U6 |
| `src/e2e/tests/offline.spec.ts` | new | U7 |
| `src/canvas-web/component.yml` | d006896 | U8 |
| `src/sync-server/component.yml` | d006896 | U8 |
| `src/board-model/component.yml` | d0c135f | U8 |
| `src/e2e/component.yml` | d006896 | U8 |
| `src/canvas-web/docs/interface-contract.md` | d006896 | U8 |
| `src/canvas-web/docs/quirks.md` | d006896 | U8 |
| `src/canvas-web/docs/dependencies.md` | d006896 | U8 |
| `src/canvas-web/docs/risk.md` | d006896 | U8 |
| `src/canvas-web/docs/test-coverage.md` | d006896 | U8 |
| `src/sync-server/docs/interface-contract.md` | d006896 | U8 |
| `src/sync-server/docs/quirks.md` | d006896 | U8 |
| `src/sync-server/docs/test-coverage.md` | d006896 | U8 |
| `src/board-model/docs/interface-contract.md` | d0c135f | U8 |
| `src/board-model/docs/test-coverage.md` | d0c135f | U8 |
| `src/e2e/docs/interface-contract.md` | d006896 | U8 |
| `src/e2e/docs/test-coverage.md` | d006896 | U8 |
| `docs/architecture-overview.md` | d006896 | U8 |
| `docs/component-registry.md` | d006896 | U8 |
| `docs/dependency-graph.md` | d006896 | U8 |
| `README.md` | d006896 | U8 |

## Units

Each test goes RED before its code goes GREEN. A test that pins behaviour the code already has proves its oracle first. A planted fault must turn it red.

### U1 - Immediate refusal of an expired token (sync-server, REQ-001 AC-2)

- `auth.test.ts`: refuses a token that expired 1 s ago with `invalid-token`. The 30 s tolerance stays for `nbf` and `iat` only.
- `sync-server.test.ts`: a provider with an expired token gets `authenticationFailed` with `invalid-token` at once. The log holds a `rejected` line and no `token-expired` line.
- `sync-server.test.ts`: the close at expiry for a live token still works.

### U2 - Token renewal, link states, and reconnect settings (canvas-web, REQ-001 AC-2, AC-3)

- `auth.test.tsx`: `getAccessToken` renews a token with less than 30 s left through oidc silent renewal before it returns one.
- `auth.test.tsx`: a failed renewal while offline keeps the session and tries again on the next connect.
- `canvas-page.test.tsx`: the reload prompt appears only when renewal fails.
- `link-state.test.ts`: provider events map to connected, reconnecting, and offline.
- `link-state.test.ts`: the unsynced change count counts local Yjs transactions since the server last acknowledged a sync. It falls to 0 on the next acknowledgement.
- `link-state.test.ts`: the provider gets a 5 s backoff cap and a 10 s dead-link timeout.
- `link-state.test.ts`: the browser `online` event starts a reconnect at once.
- `link-state.test.ts`: the session updates an awareness `heartbeat` field every 4 s, so the 10 s dead-link timeout never drops a healthy idle link (ADR-0016).
- `sync-server.test.ts` (U2 reads only): a provider that sends awareness gets its own state echoed back. If not, U2 falls back to a stateless ping answered in `onStateless`.
- `canvas-page.test.tsx`: the status line shows Reconnecting or Offline with the unsynced count. Connected stays exactly `Connected`.
- `canvas-page.test.tsx`: an `invalid-token` refusal keeps the canvas mounted and editable while renewal runs.

### U3 - Local copy in IndexedDB (canvas-web, REQ-002)

- `local-store.test.ts`: the database name is `es-canvas:{subject}:{canvasId}`.
- `local-store.test.ts`: unsynced edits load back into a new document after a reload. The unit tests stub the y-indexeddb provider, with no `fake-indexeddb`. U7 proves the real IndexedDB.
- `local-store.test.ts`: sign-out and a `forbidden` refusal clear the copy and the last known role it stores.
- `local-store.test.ts`: a page that loads with no server allows edits only for a last known owner or editor.
- `local-store.test.ts`: the page runs without a local copy when IndexedDB is not available.

### U4 - Seeded convergence test (board-model, REQ-004)

- `convergence.test.ts`: 5 documents apply 1,000 seeded operations with random order, 10% drops, and 10% duplicates. A state-vector exchange follows. Every `listStickies` output is equal.
- `convergence.test.ts`: the final sticky ids equal the ids added minus the ids deleted anywhere.
- `convergence.test.ts`: CI runs 100 fixed seeds in the existing Vitest job. A failure message holds the seed. The RED step skips the state-vector exchange and must fail with the seed.

### U5 - Delay proxy and the 20-client latency test (e2e, REQ-003)

- `scaleLatency.test.ts`: the delay proxy adds 50 ms on each hop in each direction.
- `scaleLatency.test.ts`: a sample ends only when all 19 other clients see the sticky.
- `scaleLatency.test.ts`: turn mode and burst mode each collect 200 samples or more.
- `scaleLatency.test.ts`: the gate fails when p95 reaches 200 ms.
- `ci.perf.ts` runs both modes against the CI server and adds them to the perf report. `ci.yml` names the step in the Performance job.

### U6 - Offline integration test (sync-server, REQ-001 AC-1, AC-2)

- `offline.test.ts`: a test relay cuts the link. Both sides add, edit, move, and delete, including a delete against an edit. All copies are equal within 10 s of the link's return.
- `offline.test.ts`: every copy holds each surviving sticky once, with no gaps.
- `offline.test.ts`: a token that expires during the cut gets `invalid-token`. The fresh token from the next call connects, and the edits reach the server.

### U7 - Offline browser tests (e2e, REQ-001 AC-3, REQ-002)

- `offline.spec.ts`: a cut link shows Offline with the unsynced count, and **Add sticky** stays enabled.
- `offline.spec.ts`: two pages converge within 10 s after the link returns.
- `offline.spec.ts`: unsynced edits survive a reload.
- `offline.spec.ts`: a page that loads with no server shows the local copy. An editor may edit it and a viewer may not.
- `offline.spec.ts`: sign-out clears the local copy.

### U8 - Living docs

- Component manifests gain the new modules, tests, and the y-indexeddb dependency.
- `quirks.md` and `interface-contract.md` state the merge rules: a delete wins over a concurrent edit or move. Different fields merge. The same field resolves by Yjs client id, not by time.
- `README.md` and `docs/` describe the link states, the local copy, and its clearing rules.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/index.ts`, `src/sync-server/src/auth.ts`, `src/sync-server/test/sync-server.test.ts`, `src/sync-server/test/auth.test.ts` | 1 | none | port:54329 test database |
| U2 | none | `src/canvas-web/src/session.ts`, `src/canvas-web/src/auth.ts`, `src/canvas-web/src/oidcClient.ts`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/main.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/*` apart from `local-store.test.ts` | 1 | none | none |
| U4 | none | `src/board-model/test/convergence.test.ts` | 1 | none | none |
| U5 | none | `src/e2e/perf/delayProxy.ts`, `src/e2e/perf/scaleLatency.ts`, `src/e2e/perf/scaleLatency.test.ts`, `src/e2e/perf/ci.perf.ts`, `.github/workflows/ci.yml` | 1 | none | port:8080 Keycloak, port:1240, port:5180 |
| U3 | U2 | `src/canvas-web/src/localStore.ts`, `src/canvas-web/test/local-store.test.ts`, `src/canvas-web/src/session.ts`, `src/canvas-web/src/main.tsx`, `src/canvas-web/package.json`, `pnpm-lock.yaml` | 2 | none | pnpm-lock.yaml |
| U6 | U1 | `src/sync-server/test/offline.test.ts` | 2 | none | port:54329 test database |
| U7 | U2, U3 | `src/e2e/tests/offline.spec.ts` | 3 | none | port:8080 Keycloak, port:1234, port:5173 |
| U8 | U1, U2, U3, U4, U5, U6 | `src/*/component.yml`, `src/*/docs/*`, `docs/architecture-overview.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/api-index.md` if touched, `README.md` (living docs unit) | 3 | none | none |

U3 runs after U2 because both edit `session.ts` and `main.tsx`. U6 needs the refusal from U1. U7 needs the page behaviour from U2 and U3. U1 and U6 sit in different batches, so the test database at port 54329 has one user at a time.

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | y-indexeddb 9.0.12 keeps working with Yjs 13.6 | Swap `localStore.ts` for an `idb-keyval` snapshot store behind the same module boundary |
| A-002 | A shared device signs out between users | The next user of the browser profile could read a local copy |
| A-004 | Users sign out often enough that stale local copies stay few | Copies build up in IndexedDB until sign-out. Eviction is deferred. |
| A-003 | Keycloak 26.4 silent renewal works from canvas-web after the link returns | The page falls back to a full sign-in redirect, which needs the local copy to keep the edits |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

# Execution Plan - Human sign-in and canvas access

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000005-human-auth
**Version:** 0.5.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-sign-in.md](requirements/req-001-sign-in.md) | Humans sign in and out through Keycloak with the code flow and PKCE |
| [req-002-token-check.md](requirements/req-002-token-check.md) | The sync server checks every token and closes a connection at expiry |
| [req-003-canvas-owner.md](requirements/req-003-canvas-owner.md) | The first opener owns a canvas, and the server refuses non-members |
| [req-004-sharing.md](requirements/req-004-sharing.md) | An owner shares by email with a role and removes members |
| [req-005-viewer-read-only.md](requirements/req-005-viewer-read-only.md) | A viewer reads a canvas and cannot change it |
| [req-006-origin-allowlist.md](requirements/req-006-origin-allowlist.md) | The server refuses web origins outside its allowlist |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Security | Reads or writes without a valid token and membership | 0 | Integration tests for each refusal |
| NFR-002 | Security | Delay from member removal to a closed connection | 1 s or less | Integration test with a timed close |
| NFR-003 | Security | Updates from a viewer that reach the document | 0 | Integration test with a viewer write |
| NFR-004 | Security | Tokens, passwords, or email addresses in log lines | 0 occurrences | Unit test on the log lines |
| NFR-005 | Performance | Sync latency gate | 110% of the baseline or less | Performance gate in CI |

## API Summary

`plan/current/openapi-spec.yaml` holds the contract (ADR-0015). Every route needs a bearer token, apart from `GET /health`.

| Method | Path | Caller | Purpose |
|--------|------|--------|---------|
| GET | `/health` | anyone | Liveness |
| GET | `/api/v1/canvases/{canvasId}/members` | any member | Members, invites, and the caller's role |
| PUT | `/api/v1/canvases/{canvasId}/invites/{email}` | owner | Invite an email, or change a member's role |
| DELETE | `/api/v1/canvases/{canvasId}/invites/{email}` | owner | Withdraw an invite |
| DELETE | `/api/v1/canvases/{canvasId}/members/{subject}` | owner | Remove a member and close their connections |

The WebSocket keeps the Hocuspocus protocol. The provider sends the access token, and `onAuthenticate` checks it.

## Data Model Summary

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| `canvases` | sync-server | `canvas_id` (primary key), `owner_subject`, `created_at` | One row per claimed canvas |
| `canvas_members` | sync-server | `canvas_id` and `subject` (primary key), `email`, `role`, `added_at` | Many members per canvas |
| `canvas_invites` | sync-server | `canvas_id` and `email` (primary key), `role`, `invited_by`, `invited_at` | Many invites per canvas |
| User account | Keycloak | `sub`, `email`, `email_verified`, `preferred_username` | Reaches the server only as token claims |

Migration `002_canvas_access.sql` adds the three tables. It changes no existing table. Proposal M-004 records it.

## Component Interactions

```mermaid
flowchart LR
    W[canvas-web] -->|code flow with PKCE| K[Keycloak]
    W -->|WebSocket with token| S[sync-server]
    W -->|REST /api/v1 with token| S
    S -->|key set fetch| K
    S -->|SQL through pg| P[(PostgreSQL)]
    E[e2e Node clients] -->|password grant, e2e-cli| K
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `createSyncServer` needs an `auth` option | `src/sync-server/test/sync-server.test.ts`, `src/sync-server/test/storage.test.ts`, `src/sync-server/test/import-sync.test.ts` call it and need a test verifier and tokens | U2 |
| Public interface change: the server refuses a client with no token | `src/e2e/perf/syncLatency.ts`, `src/e2e/perf/seed.ts`, `src/e2e/scripts/persist-check.ts` open providers with no token. `src/e2e/perf/seed.test.ts` and `src/e2e/perf/syncLatency.test.ts` start a server. | U6 |
| Public interface change: `main.ts` exits without `OIDC_ISSUER` | `src/sync-server/test/main.test.ts` runs `main.ts`. `src/e2e/playwright.config.ts`, `src/e2e/perf/ci.config.ts`, and `src/e2e/perf/gpu.config.ts` start the server. | U2, U6 |
| Output change: canvas-web shows a sign-in redirect, a user menu, and a Share button | `src/canvas-web/test/canvas-page.test.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx`, `src/canvas-web/test/palette-legend.test.tsx`, `src/canvas-web/test/zoom-controls.test.tsx` render `CanvasPage` with a session | U4, U5 |
| Output change: browser tests open a canvas and now meet a sign-in page | `src/e2e/tests/two-clients.spec.ts`, `src/e2e/tests/shared-changes.spec.ts`, `src/e2e/tests/pan-zoom.spec.ts`, `src/e2e/tests/json-exchange.spec.ts`, `src/e2e/perf/ci.perf.ts`, `src/e2e/perf/gpu.perf.ts` | U6 |
| Schema change: new tables `canvases`, `canvas_members`, and `canvas_invites` | none found | U2 |
| Workflow job edit: the end-to-end, Performance gate, and Docker Compose jobs in `ci.yml` start Keycloak | none found | U6 |
| New test file: `src/sync-server/test/auth.test.ts`, `src/sync-server/test/access.test.ts`, `src/sync-server/test/api.test.ts` | Picked up by `src/sync-server/vitest.config.ts` | U2, U3 |
| New test file: `src/canvas-web/test/auth.test.tsx`, `src/canvas-web/test/share-panel.test.tsx` | Picked up by the canvas-web Vitest config | U4, U5 |
| New test file: `src/e2e/tests/access.spec.ts` | Picked up by `src/e2e/playwright.config.ts` test dir | U7 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/test/import-sync.test.ts` | d0c135f | U0 |
| `deploy/keycloak/eventstorming-realm.json` | new | U1 |
| `docker-compose.yml` | d0c135f | U1 |
| `src/sync-server/src/index.ts` | d0c135f | U2 |
| `src/sync-server/src/main.ts` | d0c135f | U2 |
| `src/sync-server/src/storage.ts` | d0c135f | U2 |
| `src/sync-server/src/auth.ts` | new | U2 |
| `src/sync-server/src/access.ts` | new | U2 |
| `src/sync-server/migrations/002_canvas_access.sql` | new | U2 |
| `src/sync-server/package.json` | d0c135f | U2 |
| `pnpm-lock.yaml` | d0c135f | U2, U4 |
| `src/sync-server/src/api.ts` | new | U3 |
| `src/canvas-web/src/main.tsx` | 88ba374 | U4 |
| `src/canvas-web/src/session.ts` | 88ba374 | U4 |
| `src/canvas-web/src/auth.ts` | new | U4 |
| `src/canvas-web/package.json` | 88ba374 | U4 |
| `src/canvas-web/Dockerfile` | 88ba374 | U4 |
| `src/canvas-web/src/CanvasPage.tsx` | d0c135f | U5 |
| `src/canvas-web/src/SharePanel.tsx` | new | U5 |
| `src/canvas-web/src/styles.css` | d0c135f | U5 |
| `.github/workflows/ci.yml` | d0c135f | U6 |
| `src/e2e/playwright.config.ts` | d0c135f | U6 |
| `src/e2e/perf/ci.config.ts` | d0c135f | U6 |
| `src/e2e/perf/gpu.config.ts` | d0c135f | U6 |
| `src/e2e/perf/ci.perf.ts` | 661a906 | U6 |
| `src/e2e/perf/gpu.perf.ts` | b6d89ce | U6 |
| `src/e2e/perf/syncLatency.ts` | 661a906 | U6 |
| `src/e2e/perf/seed.ts` | b6d89ce | U6 |
| `src/e2e/scripts/persist-check.ts` | d0c135f | U6 |
| `src/e2e/auth/signIn.ts` | new | U6 |
| `src/e2e/tests/access.spec.ts` | new | U7 |
| `README.md` | d0c135f | U8 |
| `src/sync-server/component.yml` | d0c135f | U8 |
| `src/canvas-web/component.yml` | d0c135f | U8 |
| `src/e2e/component.yml` | d0c135f | U8 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U0 | none | `src/sync-server/test/import-sync.test.ts` | 1 | none | none |
| U1 | none | `deploy/keycloak/eventstorming-realm.json`, `docker-compose.yml` | 1 | none | port:8080 |
| U2 | U0 | `src/sync-server/src/*`, `src/sync-server/migrations/002_canvas_access.sql`, `src/sync-server/test/*` apart from `api.test.ts`, `src/sync-server/package.json`, `pnpm-lock.yaml` | 2 | Every later unit builds on its auth and access code | pnpm-lock.yaml, port:54329 test database |
| U3 | U2 | `src/sync-server/src/api.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/api.test.ts` | 3 | none | port:54329 test database |
| U4 | U2 | `src/canvas-web/src/auth.ts`, `src/canvas-web/src/main.tsx`, `src/canvas-web/src/session.ts`, `src/canvas-web/src/UserMenu.tsx`, `src/canvas-web/test/auth.test.tsx`, `src/canvas-web/package.json`, `src/canvas-web/Dockerfile`, `pnpm-lock.yaml` | 3 | none | pnpm-lock.yaml |
| U5 | U3, U4 | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/*` | 4 | none | none |
| U6 | U1, U2, U4 | `src/e2e/auth/*`, `src/e2e/playwright.config.ts`, `src/e2e/perf/*`, `src/e2e/scripts/persist-check.ts`, `src/e2e/tests/*` apart from `access.spec.ts`, `.github/workflows/ci.yml` | 4 | none | port:8080, port:1234, port:5173 |
| U7 | U5, U6 | `src/e2e/tests/access.spec.ts` | 5 | none | port:8080, port:1234, port:5173 |
| U8 | U1, U2, U3, U4, U5 | `src/*/component.yml`, `src/*/docs/*`, `docs/api-index.md`, `docs/component-registry.md`, `docs/architecture-overview.md`, `docs/about.md`, `docs/dependency-graph.md`, `README.md` (living docs unit) | 5 | none | none |

U2 waits for U0 because both edit `import-sync.test.ts`. U2 and U4 sit in different batches because both write `pnpm-lock.yaml`.

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | The server converts an invite only for a verified email, and Keycloak verifies emails in production | An invite reaches the wrong account |
| A-002 | The Docker Hub `keycloak/keycloak:26.4` image matches the `quay.io` release | Pin an image digest |
| A-003 | Keycloak becomes ready within 60 s on a CI runner | CI jobs need a longer wait |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

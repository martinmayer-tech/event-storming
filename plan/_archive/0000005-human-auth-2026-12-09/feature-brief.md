---
title: "Feature Brief - Human sign-in and canvas access"
summary: "Humans sign in through OpenID Connect against Keycloak, and each canvas enforces its own access control."
status: "approved"
version: "0.5.0"
---
# Feature Brief - Human sign-in and canvas access

**Feature ID:** 0000005-human-auth

## Business Goal

Today any client reads and writes any canvas. The north star requires authentication and per-canvas access control on every canvas. Humans sign in through OpenID Connect. Keycloak in Docker Compose serves as the test identity provider. Each canvas has an owner who shares it by email with editors and viewers.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Sign in and out | As a facilitator, I sign in through the identity provider and sign out again, so that only known people reach a canvas | must-have | 1 |
| Owner on first open | As a facilitator, I become the owner of a canvas I open first, so that I control who joins it | must-have | 1 |
| Share with a role | As an owner, I share a canvas by email as editor or viewer and remove a member, so that I choose who edits | must-have | 1 |
| Origin allowlist | As an operator, I list the web origins the server accepts, so that another site cannot reach a canvas through the browser | must-have | 1 |

## Waves

| Wave | Features Included | Ships When |
|------|-------------------|------------|
| 1 | All four | Every test passes, and an end-to-end test signs in two users through Keycloak |

## Target Architecture

### Components

| Component | Type | New or Existing | Responsibility |
|-----------|------|-----------------|---------------|
| sync-server | microservice | existing | Checks tokens, origins, and roles. Owns membership and the sharing API. |
| canvas-web | microfrontend | existing | Sign-in flow, user menu, Share panel, and read-only mode for viewers |
| e2e | test suite | existing | Signs in through Keycloak in every end-to-end and performance test |
| Keycloak realm | configuration | new | Test realm with the canvas-web and e2e-cli clients and test users |

### Data Ownership

| Data Store | Owner Component | Shared With |
|------------|----------------|-------------|
| `canvases` table (PostgreSQL) | sync-server | none |
| `canvas_members` table | sync-server | canvas-web through the sharing API |
| `canvas_invites` table | sync-server | canvas-web through the sharing API |
| User accounts | Keycloak | sync-server through signed tokens |

### Integration Points

| From | To | Method | Contract |
|------|-----|--------|----------|
| canvas-web | Keycloak | OpenID Connect, code flow with PKCE | Public client `canvas-web` |
| canvas-web | sync-server | WebSocket with a bearer token | Hocuspocus `token`, checked in `onAuthenticate` |
| canvas-web | sync-server | REST under `/api` | OpenAPI 3.1 spec |
| sync-server | Keycloak | HTTPS key set fetch | JSON Web Key Set at `OIDC_JWKS_URL` |

## Stack

| Concern | Decision |
|---------|----------|
| Language | TypeScript |
| Runtime | Node.js 22 |
| Framework | Hocuspocus server, with `onRequest` for the REST API |
| Frontend | React 19 with Vite, PixiJS 8, oidc-client-ts 3.5.0 |
| Token check | jose 6.3.1 |
| Identity provider | Keycloak 26.4 in Docker Compose |
| Database | PostgreSQL 16 |
| Testing | Vitest, Playwright |
| CI | GitHub Actions |
| Build target | docker |

## Scope Boundaries

### In Scope
- Keycloak in Docker Compose with an imported test realm.
- Sign-in, sign-out, and token renewal in canvas-web.
- Token, origin, and role checks on the sync server.
- Membership tables, a migration, and a REST sharing API.
- A Share panel for owners and a read-only canvas for viewers.
- The fix for the flaky `import-sync.test.ts` from the baseline.

### Out of Scope
- Agent tokens and the agent API (row 0000007).
- A canvas list page and canvas names.
- Email delivery of invitations.
- Production identity provider set-up.

### Deferred
- Server-side validation of each Yjs update (backlog 0000013). Row 0000007 takes it.

## Non-Functional Requirements

| NFR | Target | Measurement |
|-----|--------|-------------|
| Access | 0 canvas reads or writes without a valid token and membership | Integration tests |
| Revocation | A removed member loses the open connection within 1 s | Integration test |
| Token check cost | The sync gate stays within 110% of its baseline | Performance gate |

## Constraints and Assumptions

### Constraints
- The north star fixes OpenID Connect and Keycloak for tests. Tests never call a real identity provider.
- `quay.io` sits outside the network allowlist, so Compose pulls `keycloak/keycloak` from Docker Hub.

### Assumptions
- Keycloak verifies email addresses, so an invite by email reaches the right person.

## Scenario Paths

**Happy path:**

> Alice signs in and opens a new canvas as owner. She shares it with Bob as editor. Bob signs in and edits it live with Alice.

**First-run path:**

> `docker compose up` starts Keycloak with the test realm. The first signed-in user who opens a canvas id becomes its owner.

**Error / sad path:**

> The server refuses a missing, forged, or expired token, a non-member, a viewer write, and a foreign origin. canvas-web shows an access message.

**Cross-session continuity:**

> Membership persists in PostgreSQL. A removed member loses the open connection at once. An expired token closes the connection, and the client reconnects with a fresh token.

## Acceptance Criteria

- [ ] A user signs in through Keycloak and signs out again.
- [ ] The first opener of a canvas becomes its owner, and the server refuses a non-member.
- [ ] An owner shares by email as editor or viewer, and a viewer cannot write.
- [ ] The server refuses a foreign origin.

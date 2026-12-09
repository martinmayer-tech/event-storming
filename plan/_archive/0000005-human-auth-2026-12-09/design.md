# Design - 0000005-human-auth

## Feature
- Problem: any client reads and writes any canvas. Nothing identifies a person or limits a canvas to its members.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000004 and 0000014)
- Feature ID: 0000005-human-auth
- Discovery: see `plan/current/discovery.md`
- Version: 0.5.0 (minor bump from 0.4.0)

## Product Layer
- User stories:
  - US-001: As a facilitator, I sign in through the identity provider and sign out again, so that only known people reach a canvas
  - US-002: As a facilitator, I become the owner of a canvas I open first, so that I control who joins it
  - US-003: As an owner, I share a canvas by email as editor or viewer and remove a member, so that I choose who edits
  - US-004: As an operator, I list the web origins the server accepts, so that another site cannot reach a canvas through the browser
- Acceptance criteria confirmed: 4 at brief level. P1 expands each story.
- Constraints: ADR-0003, ADR-0004, ADR-0009, ADR-0010, ADR-0011
- Integrations: Keycloak 26.4 (OpenID Connect), PostgreSQL 16

## Architecture Layer
- Latency target: the sync gate stays within 110% of its baseline. A removed member loses the connection within 1 s.
- Availability target: deferred - recorded in scope
- Scalability target: one membership lookup per connection, indexed by canvas and subject
- Security: every WebSocket connection and API call needs a valid access token. jose checks the signature, issuer, audience, and expiry. The audience is `sync-server`. Roles: owner, editor, and viewer. A viewer connects read-only. The server refuses origins outside `ALLOWED_ORIGINS`. SQL uses parameters only. Data classification: internal, with user subject ids and email addresses.
- Data privacy: email addresses of members and invitees. No other personal data.
- Observability: JSON log lines for refused connections with a reason, and for each membership change
- Cost boundary: not constrained

## Engineering Layer
- Stack: React 19, Vite, PixiJS 8, oidc-client-ts 3.5.0 / Hocuspocus 4.10, jose 6.3.1 / PostgreSQL 16, pg 8.23.1 / Keycloak 26.4 / Compose, GitHub Actions / Build target: docker
- Components:
  - sync-server: token check, origin check, roles, membership store, REST sharing API, migration 002
  - canvas-web: sign-in flow, user menu, Share panel, read-only mode, access messages
  - e2e: sign-in helpers for Playwright and for Node clients, Keycloak in the CI jobs
  - Keycloak realm file under `deploy/keycloak/`
- Data ownership: sync-server owns `canvases`, `canvas_members`, and `canvas_invites`. Keycloak owns user accounts.
- Deployment: Docker Compose adds a `keycloak` service with the imported realm. sync-server reads `OIDC_ISSUER`, `OIDC_AUDIENCE`, `OIDC_JWKS_URL`, and `ALLOWED_ORIGINS`.
- API versioning: the REST API lives under `/api/v1`

## Component Paths
- src/sync-server/
- src/canvas-web/
- src/e2e/
- deploy/keycloak/
- docs/
- .github/workflows/
- docker-compose.yml
- pnpm-lock.yaml
- package.json
- product.yml
- README.md

## Scope
- In:
  - Keycloak in Compose and CI with a test realm
  - Sign-in, sign-out, and token renewal in canvas-web
  - Token, origin, and role checks on the sync server, with closure at token expiry
  - Membership tables, migration 002, and the REST sharing API
  - Share panel, read-only mode, and access messages in canvas-web
  - The fix for the flaky `import-sync.test.ts`
- Out: agent tokens and the agent API (row 0000007), a canvas list page, email delivery of invitations, and a production identity provider
- Deferred: server-side validation of each Yjs update (backlog 0000013). Row 0000007 takes it. Viewers cannot write, so this row adds no new untrusted writer class.

## Assumptions
- The server accepts an invite only for a verified email - impact if wrong: an invite reaches the wrong account
- The Docker Hub `keycloak/keycloak` image matches the `quay.io` release - impact if wrong: pin a digest

## Risks
- Keycloak adds 20 to 40 s to each CI job that needs it: likelihood high, impact low. Mitigation: start it first and wait on its health endpoint.
- Login steps make the perf suite slower or noisier: likelihood medium, impact medium. Mitigation: sign in before the timed steps.
- The first opener claims a canvas id that someone else meant to use: likelihood low, impact low. Mitigation: canvas-web creates random UUIDs.
- Test user passwords sit in the realm file: likelihood high, impact low. Mitigation: test-only realm, ports bound to 127.0.0.1, and a README warning.

## Dependencies
- Upstream: rows 0000001 to 0000004 and 0000014
- Downstream: row 0000007 adds agent tokens beside human tokens
- Approved dependencies: oidc-client-ts 3.5.0, jose 6.3.1, the keycloak/keycloak:26.4 image

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sign-in | ravintio-implement | Keycloak realm, Compose service, and the canvas-web OIDC flow |
| REQ-002 - token-check | ravintio-implement | Sync server token check and expiry, with integration tests |
| REQ-003 - canvas-owner | ravintio-implement | Migration, membership store, and claim on first open |
| REQ-004 - sharing | ravintio-implement | REST API, invites, removal, and the Share panel |
| REQ-005 - viewer-read-only | ravintio-implement | Read-only connections for viewers and the view-only canvas |
| REQ-006 - origin-allowlist | ravintio-implement | Origin check on the upgrade and on the API |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 05:53 AM UTC

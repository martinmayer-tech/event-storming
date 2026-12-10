# Design - 0000007-agent-api

## Feature
- Problem: only a person with a browser sign-in can reach a canvas. Agents have no token, no documented API, and no live feed. The server stores any Yjs update without a schema check, so a modified client or agent can write bad data.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000006 and 0000014)
- Feature ID: 0000007-agent-api
- Discovery: see `plan/current/discovery.md`
- Version: 0.7.0 (minor bump from 0.6.0)

## Product Layer
- User stories:
  - US-001: As a canvas owner, I issue and revoke named agent tokens with a role, so that I control what each agent may do
  - US-002: As an agent, I use a versioned REST API for every sticky and canvas action, so that I can do what a human can
  - US-003: As an agent, I receive each sticky change as it happens over a WebSocket, so that I react while humans edit
  - US-004: As a canvas member, I trust that every stored sticky meets the schema, whoever wrote it, so that bad data never reaches my canvas
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story. US-001 covers the API reference page through REQ-002.
- Constraints: ADR-0003, ADR-0012, ADR-0013, ADR-0014, ADR-0015, ADR-0016
- Integrations: none new. Agents call the existing sync server.

## Architecture Layer
- Latency target: a REST sticky write reaches a connected client with p95 below 200 ms on a local run. The spike measured 1.02 ms.
- Availability target: tokens and revocations survive a server restart.
- Scalability target: 20 concurrent collaborators per canvas, humans and agents mixed. At most 20 active agent tokens per canvas.
- Security:
  - Agent tokens are `esa_` plus 43 base64url characters from 32 random bytes. The server stores only the SHA-256 hash and shows the secret once.
  - Each token binds to one canvas and one role, editor or viewer. Tokens expire after 90 days by default, and at most after 365.
  - Only the owner, signed in through OIDC, can issue, list, or revoke tokens. An agent token can never issue one.
  - Revocation closes the token's open connections within 1 s.
  - A `beforeSync` check runs every Yjs update against a shadow document and the ADR-0003 schema. The REST path runs the same check.
  - Data classification: internal. Agent token hashes are secret.
- Data privacy: a token stores its name, role, creator subject, and times. No new personal data.
- Observability: the server logs token issue and revocation by token id, and each refused update by reason. Logs never hold a secret.
- Cost boundary: not constrained

## Engineering Layer
- Stack: React 19, Vite, PixiJS 8 / Yjs 13.6, Hocuspocus 4.10, `pg`, `jose`, `ws` 8.23.2 / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - board-model: a shared schema check for a changed sticky, and the input checks for REST writes
  - sync-server: agent tokens and their checks, sticky and canvas REST routes, the JSON event stream, and the update check
  - canvas-web: an **Agents** section in the **Share** panel for the owner, and a final refusal on `invalid-update`
  - e2e: browser tests for issuing a token, an agent edit, and revocation
- Dependency order: board-model, then sync-server, then canvas-web and e2e.
- Data ownership: sync-server owns the new `agent_tokens` table and keeps `canvas_documents`.
- Deployment: migration `003_agent_tokens.sql`, additive. No change to Compose or CI services.
- API versioning: new routes join `/api/v1` and break no existing route. The OpenAPI file moves to 0.7.0.

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- src/e2e/
- docs/
- .github/workflows/
- pnpm-lock.yaml
- package.json
- product.yml
- README.md

## Scope
- In:
  - Agent token issue, list, and revoke for the owner, through the API and the **Share** panel
  - Agent tokens on the REST API and on the Yjs sync endpoint
  - REST sticky actions: list, read, add, edit, move, re-kind, and delete
  - REST canvas export and import in the version 1 canvas file format
  - A JSON event stream WebSocket of sticky changes, each with its actor kind and id
  - The server-side update check for every writer (backlog 0000013)
  - The OpenAPI file, `docs/api-index.md`, and an agent API reference page
- Out: the MCP server (row 0000008), presence and history marks (row 0000009), and tokens that span canvases
- Deferred: per-token rate limits. Each canvas already caps message size at 1 MiB, and no story in this row needs a rate limit.

## Assumptions
- An agent works on one canvas per token - impact if wrong: a later row adds account-wide tokens
- Owners keep a secret safe once the page shows it - impact if wrong: the owner revokes the token and issues a new one

## Risks
- A forged client can fill the log, because Hocuspocus logs every refusal with `console.error`: likelihood medium, impact low. Mitigation: the server logs one line per refusal, and the risk register tracks it.
- The shadow document doubles memory per loaded canvas: likelihood high, impact low. Mitigation: a 2,000-sticky canvas holds about 500 KB.
- A client that writes a sticky one field per transaction gets refused: likelihood low, impact medium. Mitigation: `addSticky` writes the whole map at once, and the docs state the rule.
- Old stored canvases may hold data the check now refuses: likelihood low, impact low. Mitigation: the check reads only the keys an update changes.

## Dependencies
- Upstream: rows 0000001 to 0000006 and 0000014
- Downstream: row 0000008 builds the MCP server on this API. Row 0000009 reads the actor kind and id.
- Approved dependencies: `ws` 8.23.2 and `@types/ws` 8.18.2, for the event stream. Hocuspocus's socket layer serves only its own path.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - agent-tokens | ravintio-implement | Token table, store, checks, owner routes, and the Share panel section |
| REQ-002 - rest-canvas-actions | ravintio-implement | Sticky and canvas routes through a direct connection, with the API reference |
| REQ-003 - event-stream | ravintio-implement | JSON event WebSocket under `/api/v1` |
| REQ-004 - update-validation | ravintio-implement | Shadow document check in `beforeSync` and in the REST path |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 02:24 AM UTC

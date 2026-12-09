# Design - 0000006-sync-resilience

## Feature
- Problem: a token that expires during an outage stops offline edits from syncing, and a reload discards them. No test proves latency at scale or convergence under drops and reordering.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000005 and 0000014)
- Feature ID: 0000006-sync-resilience
- Discovery: see `plan/current/discovery.md`
- Version: 0.6.0 (minor bump from 0.5.0)

## Product Layer
- User stories:
  - US-001: As a facilitator, I keep editing during an outage and my edits merge afterwards, so that a dropped link costs no work
  - US-002: As a facilitator, my unsynced edits survive a reload or a closed tab, so that I lose nothing before the next sync
  - US-003: As a facilitator among 20, I see each change within 200 ms at p95, so that the room works as one
  - US-004: As a maintainer, I run a seeded test that reorders, drops, and duplicates updates, so that I know every copy converges
- Acceptance criteria confirmed: 4 at brief level. P1 expands each story.
- Constraints: ADR-0003, ADR-0009, ADR-0010, ADR-0011, ADR-0013, ADR-0014
- Integrations: Keycloak 26.4 silent renewal, browser IndexedDB

## Architecture Layer
- Latency target: p95 below 200 ms for 20 clients with 50 ms of delay on each hop
- Availability target: a client keeps editing through any outage. Edits reach the server within 10 s after the link returns.
- Scalability target: 20 concurrent collaborators on one canvas
- Security: the server refuses an expired token at once with `invalid-token`. Local copies sit in IndexedDB per subject and canvas. Sign-out and a `forbidden` refusal clear them. Edits from a local copy need a last known editor or owner role. The server still enforces every role. Data classification: internal.
- Data privacy: canvas content stays on the signed-in user's browser until sign-out. No new personal data.
- Observability: the page shows connected, reconnecting, or offline with the count of unsynced changes. The server logs the existing `rejected` lines.
- Cost boundary: not constrained

## Engineering Layer
- Stack: React 19, Vite, PixiJS 8, oidc-client-ts 3.5.0, y-indexeddb 9.0.12 / Yjs 13.6, Hocuspocus 4.10 / Vitest, Playwright / GitHub Actions / Build target: docker
- Components:
  - canvas-web: token renewal before reconnect, a local store module, link states, and reconnect settings
  - sync-server: an immediate refusal of an expired token
  - board-model: the seeded convergence test
  - e2e: the 20-client latency test, a delay proxy, and offline browser tests
- Data ownership: sync-server owns canvas documents. canvas-web owns the local copies in the browser.
- Deployment: no change to Compose or CI services. CI runs the new tests in the existing jobs.
- API versioning: no API change

## Component Paths
- src/canvas-web/
- src/sync-server/
- src/board-model/
- src/e2e/
- docs/
- .github/workflows/
- pnpm-lock.yaml
- package.json
- product.yml
- README.md

## Scope
- In:
  - Token renewal before each reconnect, and the server's immediate `invalid-token` refusal of an expired token
  - Reconnect settings: a 5 s backoff cap, a 10 s dead-link timeout, and a reconnect on the browser `online` event
  - A local copy per subject and canvas in IndexedDB, with clearing on sign-out and on `forbidden`
  - Link states and the unsynced change count on the page
  - The 20-client latency test, the seeded convergence test, an offline integration test, and offline browser tests
  - Docs for the merge rules
- Out: sign-in while the identity provider is unreachable, a service worker, and conflict choices for the user
- Deferred: server-side validation of each Yjs update (backlog 0000013). Row 0000007 takes it.

## Assumptions
- y-indexeddb 9.0.12 keeps working with Yjs 13.6 - impact if wrong: swap the module for an `idb-keyval` snapshot store
- A shared device signs out between users - impact if wrong: the next user of the browser profile could read a local copy

## Risks
- The latency test proves the Node path only, not the browser render path: likelihood high, impact low. Mitigation: the frame-time gate already covers rendering.
- A slow CI runner pushes p95 near 200 ms: likelihood low, impact medium. Mitigation: the spike measured 108 to 120 ms, which leaves 80 ms of headroom.
- y-indexeddb has had no release since 2023-11: likelihood medium, impact low. Mitigation: a small module boundary and a browser test.
- Same-field conflicts resolve by client id, not by time: likelihood medium, impact low. Mitigation: docs state the rule.

## Dependencies
- Upstream: rows 0000001 to 0000005 and 0000014
- Downstream: row 0000007 agents reuse the reconnect and token rules
- Approved dependencies: y-indexeddb 9.0.12

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - edit-through-outage | ravintio-implement | Token renewal, server refusal of expired tokens, reconnect settings, and link states |
| REQ-002 - local-copy | ravintio-implement | IndexedDB store per subject and canvas, with clearing rules |
| REQ-003 - latency-at-scale | ravintio-implement | Delay proxy and the 20-client latency test in CI |
| REQ-004 - convergence-proof | ravintio-implement | Seeded convergence test in board-model |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 09:54 PM UTC

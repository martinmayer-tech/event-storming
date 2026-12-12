# Design - 0000035-tutorial-progress-rate-limit

## Feature
- Problem: `PUT /tutorial-progress` takes any number of 256 KiB writes, so one member can flood the database.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000034)
- Feature ID: 0000035-tutorial-progress-rate-limit
- Discovery: see `plan/current/discovery.md`
- Version: sync-server 0.18.0 and canvas-web 0.23.1. The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an operator, I get a per-person limit on progress writes, so that one member cannot flood the database
  - US-002: As a learner, I keep my latest progress on the server after a refusal, so that the limit never loses my step
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands each story.
- Constraints: ADR-0035, ADR-0045
- Integrations: the sync-server REST route and the canvas-web progress writer

## Architecture Layer
- Latency target: the limit check adds no database call.
- Availability target: unchanged
- Scalability target: the limiter keeps at most one entry per person and canvas with a write in the last 10 s.
- Security:
  - A person may PUT 20 times per 10 s per canvas. The 21st call answers 429 `rate-limited` and writes nothing.
  - The limiter keys on the verified token subject and the canvas id.
- Data privacy: the limiter holds subjects and times in memory only.
- Observability: a refused call logs as other 4xx answers do today.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, Hocuspocus / React / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - sync-server: `src/rateLimit.ts` holds a sliding-window limiter. `canvasApi.ts` checks it before `store.put`. `index.ts` wires it in. `docs/openapi.yaml` gains a 429 on the PUT.
  - canvas-web: `createSyncedTutorialProgress` waits 10 s after a 429, then sends the latest record.
- Dependency order: the limiter, then the route, then the client retry, then docs.
- Data ownership: sync-server owns the limiter state.
- Deployment: unchanged
- API versioning: additive. A new 429 response on an existing route.

## Component Paths
- src/sync-server/
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the limiter, the 429 answer, the OpenAPI response, and the browser retry
- Out: limits on other routes, and a shared limiter across server instances
- Deferred: none

## Assumptions
- One sync-server process serves a canvas, so an in-memory limiter sees every write. Impact if wrong: each process allows 20 per 10 s.

## Risks
- The limit refuses a fast learner: likelihood low, impact low. Mitigation: the browser sends one call at a time and retries the latest record.
- The limiter map grows: likelihood low, impact medium. Mitigation: it drops keys with no write in the window.

## Dependencies
- Upstream: row 0000032 (progress on the sync server)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - progress-write-limit | ravintio-implement | Server limiter and route check |
| REQ-002 - retry-after-refusal | ravintio-implement | Browser writer retry |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 03:05 AM UTC

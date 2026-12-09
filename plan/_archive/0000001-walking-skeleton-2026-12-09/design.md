# Design - 0000001-walking-skeleton

## Feature
- Problem: the team has no running canvas, so no later feature can prove real-time sync between two clients.
- Adoption mode: greenfield (signal: `src/` holds only `README.md`, no archive, no `product.yml`)
- Feature ID: 0000001-walking-skeleton
- Discovery: see `plan/current/discovery.md`
- Version: 0.1.0 (minor bump from 0.0.0, greenfield baseline)

## Product Layer
- User stories:
  - US-001: As a developer, I add and list stickies in a shared document, so that every client holds the same canvas state
  - US-002: As a collaborator, I connect to a canvas by id, so that my edits reach every other client on that canvas
  - US-003: As a facilitator, I open a canvas URL and add a sticky, so that the team sees the start of a map
  - US-004: As a facilitator, I see a sticky that a collaborator adds, so that we work on one shared map
  - US-005: As a developer, I start the stack with one command and get CI checks on each pull request, so that main stays green
- Acceptance criteria confirmed: 5
- Constraints: north-star stack. No whiteboard SDK with a restrictive licence.
- Integrations: none outside the repo

## Architecture Layer
- Latency target: a sticky shows in a second client within 1 s (Playwright). Row 6 owns the 200 ms p95 target.
- Availability target: deferred - local runs only until later rows
- Scalability target: deferred - row 6 sets 20 collaborators
- Security: no auth until row 5. The sync server accepts canvas ids that match `^[a-z0-9-]{1,64}$` and rejects others. Data class: internal, no PII.
- Data privacy: no regulated data
- Observability: standard defaults. The sync server logs connect, disconnect, and rejection events as JSON lines and serves `GET /health`.
- Cost boundary: not constrained

## Engineering Layer
- Stack:
  - Frontend: React 19 with Vite and PixiJS 8
  - Backend: Hocuspocus on Node.js 22
  - Database, ORM, IaC, and cloud: none
  - Compute: Docker Compose
  - CI: GitHub Actions
  - Build target: local (Docker Compose is the run target. See ADR-0004.)
- Components:
  - `board-model`: the Yjs document schema and pure sticky operations.
  - `sync-server`: the Hocuspocus server that relays canvas documents by id.
  - `canvas-web`: the React page that renders one canvas with PixiJS and edits it.
- Data ownership: `sync-server` owns the canvas documents. `canvas-web` reads and writes them only through the Yjs protocol and `board-model` operations.
- Deployment: Docker Compose runs `sync-server` on port 1234 and `canvas-web` on port 5173. CI runs both as Node processes for tests and builds the Compose images.
- Dependency order: board-model, then sync-server, then canvas-web.
- API versioning: not applicable (no public API until row 7)

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- src/e2e/
- .github/workflows/
- docs/
- package.json
- pnpm-workspace.yaml
- pnpm-lock.yaml
- tsconfig.base.json
- eslint.config.js
- docker-compose.yml
- README.md
- product.yml
- .npmrc
- .nvmrc

## Scope
- In: pnpm workspace, three components, add-sticky flow, two-client sync, Docker Compose, CI workflow
- Out: sticky types, edit, move, delete, pan, zoom, auth, agents
- Deferred:
  - Persistence (row 4). Blocks restart survival.
  - Auth and access control (row 5). Blocks any shared deployment.
  - Offline, latency, and scale targets (row 6). Blocks the 200 ms p95 claim.

## Assumptions
- Headless Chromium renders WebGL through SwiftShader - impact if wrong: the end-to-end test asserts through the DOM mirror, so it still passes.
- GitHub Actions runners can install Playwright Chromium - impact if wrong: CI end-to-end job fails.

## Risks
- CI WebGL support: likelihood low, impact medium. Mitigation: an accessible DOM list mirrors the stickies.
- Hocuspocus major version changes: likelihood low, impact medium. Mitigation: pin the version in the lockfile.

## Dependencies
- Upstream: none
- Downstream: rows 2 to 11
- Approved dependencies: yjs, @hocuspocus/server, @hocuspocus/provider, react, react-dom, pixi.js, vite, @vitejs/plugin-react, typescript, vitest, @playwright/test, eslint, typescript-eslint, @eslint/js, ws, tsx

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - board-model | ravintio-implement | Pure domain logic through the TDD loop |
| REQ-002 - sync-server | ravintio-implement | Integration-tested server code |
| REQ-003 - canvas-page | ravintio-implement | Frontend code with component tests |
| REQ-004 - two-client-e2e | ravintio-implement | Playwright test plus the code it drives |
| REQ-005 - run-and-ci | ravintio-implement | Compose and workflow files checked by CI |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 01:41 AM UTC

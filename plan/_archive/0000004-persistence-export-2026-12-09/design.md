# Design - 0000004-persistence-export

## Feature
- Problem: a canvas lives only in server memory, so a restart or an empty room erases it. No canvas moves in or out as a file.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000003 and 0000014)
- Feature ID: 0000004-persistence-export
- Discovery: see `plan/current/discovery.md`
- Version: 0.4.0 (minor bump from 0.3.0)

## Product Layer
- User stories:
  - US-001: As a facilitator, I reopen a canvas after the server restarts, so that I lose no sticky
  - US-002: As a facilitator, I return to a canvas after every collaborator has left, so that the map waits for the next session
  - US-003: As a facilitator, I download a canvas as a JSON file, so that I keep a copy or move it elsewhere
  - US-004: As a facilitator, I load a JSON file into a canvas, so that I restore or merge a saved map
- Acceptance criteria confirmed: 4 at brief level. P1 expands each story.
- Constraints: ADR-0003, ADR-0004, ADR-0007, ADR-0009, ADR-0010
- Integrations: PostgreSQL 16

## Architecture Layer
- Latency target: a change reaches PostgreSQL within 2 s. The sync gate stays within 110% of its baseline.
- Availability target: deferred - recorded in scope
- Scalability target: one row per canvas, tested with 2,000 stickies
- Security: no auth until row 0000005. The database listens on the Compose network only. Import validates every field through board-model and caps the file at 5 MB and 10,000 stickies. SQL uses parameters only. Data classification: internal workshop content, no personal data beyond sticky text.
- Data privacy: no regulated data
- Observability: JSON log lines for storage events: migrations applied, canvas loaded, canvas stored, and storage errors
- Cost boundary: not constrained

## Engineering Layer
- Stack: React 19, Vite, PixiJS 8 / Hocuspocus 4.10, Node.js 22 / PostgreSQL 16 / pg 8.23.1, no ORM / Docker Compose / GitHub Actions / Build target: docker
- Components:
  - board-model: owns the canvas JSON format, with export, parse, and merge import
  - sync-server: stores each canvas document in PostgreSQL and runs its migrations
  - canvas-web: **Export JSON** and **Import JSON** controls
  - e2e: a two-client Playwright test for export and import
- Data ownership: sync-server owns `canvas_documents` and `schema_migrations`. board-model owns the JSON format. Stickies change only through board-model.
- Deployment: Docker Compose adds a `postgres:16-alpine` service with a named volume. sync-server waits for its health check and reads `DATABASE_URL`.
- API versioning: the JSON format carries `format` and `version` fields, starting at version 1

## Component Paths
- src/board-model/
- src/sync-server/
- src/canvas-web/
- src/e2e/
- docs/
- .github/workflows/
- docker-compose.yml
- pnpm-lock.yaml
- package.json
- product.yml
- README.md

## Scope
- In:
  - PostgreSQL storage with SQL migrations, a Compose service, and a CI service
  - Store on change and on shutdown, with restart tests
  - The JSON format, and the export and import controls
- Out: authentication (row 0000005), an HTTP or agent export API (row 0000007), edit history (row 0000009), and database backups
- Deferred: server-side validation of each Yjs update (backlog 0000013). It blocks nothing here, because import validates on the client through board-model.

## Assumptions
- The full Yjs state for 2,000 stickies stays under 1 MB per row - impact if wrong: stores slow down and need incremental updates
- Hocuspocus database extension 4.10.0 stays in step with the server version - impact if wrong: a version bump needs both packages

## Risks
- A crash, not a graceful stop, loses up to 2 s of edits on the server: likelihood low, impact low. Mitigation: clients keep their state and resend it on reconnect.
- PostgreSQL in CI adds start-up time and a new failure point: likelihood medium, impact low. Mitigation: a service health check.
- A sticky in an imported file reuses an id from another canvas: likelihood medium, impact low. Mitigation: import merges by id within the target canvas only.

## Dependencies
- Upstream: rows 0000001 to 0000003 and 0000014
- Downstream: row 0000005 adds access control, row 0000007 adds an export API
- Approved dependencies: pg 8.23.1, @types/pg, @hocuspocus/extension-database 4.10.0, the postgres:16-alpine image

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - postgres-storage | ravintio-implement | Server storage, migrations, and restart tests |
| REQ-002 - canvas-kept-when-empty | ravintio-implement | Store on the last disconnect, with an integration test |
| REQ-003 - json-export | ravintio-implement | board-model format plus a canvas-web control |
| REQ-004 - json-import | ravintio-implement | board-model validation and merge plus a canvas-web control |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 05:13 AM UTC

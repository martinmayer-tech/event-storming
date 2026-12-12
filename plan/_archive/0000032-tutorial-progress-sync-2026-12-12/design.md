# Design - 0000032-tutorial-progress-sync

## Feature
- Problem: tutorial progress lives in one browser, so a learner on another computer starts the tutorial again.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000031)
- Feature ID: 0000032-tutorial-progress-sync
- Discovery: see `plan/current/discovery.md`
- Version: 0.23.0 (minor bump from 0.22.0, new routes and a new table, no broken format)

## Product Layer
- User stories:
  - US-001: As a learner, I open the canvas in another browser, so that the tutorial resumes at my saved step
  - US-002: As a canvas member, I read and write only my own progress record, so that no one else sees or changes it
  - US-003: As a learner on a failing network, I keep my progress in the browser, so that the tutorial still works
- Acceptance criteria confirmed: 5 criteria at brief level. P1 expands each story.
- Constraints: ADR-0035, ADR-0036, ADR-0038, ADR-0042, ADR-0044
- Integrations: the tutorial panel, the progress store, and the per-canvas REST API

## Architecture Layer
- Latency target: the page start waits at most 2 s for the server record, beside `openCanvas`.
- Availability target: a failed server call leaves the browser copy working.
- Scalability target: one row per person and canvas. A record holds at most 256 KiB.
- Security:
  - Both routes take the bearer token and check the origin and canvas membership, as the other canvas routes do.
  - The server reads the subject from the verified token. No path or body names a subject.
  - Agents get 403. Viewers may call both routes, since progress never changes the canvas.
  - The server checks the record shape. It needs version 3, a step id of 1 to 64 characters, a snapshot, at most 3 event names, and a boolean.
  - The browser parses each server record with the ADR-0044 loader, so a crafted record can't add a field.
  - Data classification: internal. The record holds sticky ids, kinds, and positions. It holds no sticky text, email, or name.
- Data privacy: no regulated data. Deleting the canvas deletes its records.
- Observability: the route logs its operation, canvas, and refusal code. It never logs the body.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js with Hocuspocus and PostgreSQL, React 19 with Vite / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - sync-server:
    - `migrations/005_tutorial_progress.sql`: table `tutorial_progress` with `canvas_id` (references `canvases`, cascade), `subject`, `record` jsonb, and `updated_at`. Primary key on canvas and subject. Proposal M-008.
    - `tutorialProgress.ts`: `isProgressRecord`, `createMemoryTutorialProgressStore`, and `createPostgresTutorialProgressStore` with `get` and `put`.
    - `canvasApi.ts`: `GET /tutorial-progress` answers 200 with the record, or 204 with none. `PUT /tutorial-progress` stores the body and answers 204. A bad record gets 400 `invalid-body`, and an oversized one gets 400 `body-too-large`.
    - `index.ts`: builds the store by storage mode and passes it to the handler.
    - `openapi.yaml`: both operations and the `TutorialProgress` schema.
  - canvas-web:
    - `tutorialProgressApi.ts`: `load()` and `save(progress)` with the bearer token, as `voiceApi.ts` does.
    - `tutorialProgress.ts`: `parseProgressRecord(value)` reads an object as the loader reads a string. `pullTutorialProgress(local, api, timeoutMs)` writes the server record to the browser. With none on the server, it uploads the browser record. `createSyncedTutorialProgress(local, api)` saves to both and sends the latest record one call at a time.
    - `main.tsx`: runs the pull beside `openCanvas` and hands the synced store to the page.
  - e2e: a second browser context for the same person opens the canvas at the saved step.
- Dependency order: sync-server, then canvas-web, then e2e.
- Data ownership: sync-server owns `tutorial_progress`. canvas-web owns the browser copy and the record format.
- Deployment: migration 005 runs at start, as migrations 001 to 004 do. No Compose change.
- API versioning: additive routes under `/api/v1`

## Component Paths
- src/sync-server/
- src/canvas-web/
- src/e2e/
- docs/
- product.yml
- README.md

## Scope
- In: the table, the stores, the two routes, the client, the pull at page start, and the save push
- Out: live push of progress between open browsers, deleting a record from the app
- Deferred: none

## Assumptions
- The server record wins at page start. Impact if wrong: a learner who went further offline in one browser loses those steps.

## Risks
- Two open browsers save in turn: likelihood low, impact low. Mitigation: the last save wins, and each page start pulls the newest record.
- A save on each action writes often: likelihood low, impact low. Mitigation: the panel saves only on a step change, a new action name, or the heard state.
- The server refuses a large snapshot: likelihood low, impact low. Mitigation: the browser keeps its copy, and the cap leaves room for about 2,000 stickies.

## Dependencies
- Upstream: row 0000031 (record version 3)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - server-progress | ravintio-implement | Pull, push, and the browser test |
| REQ-002 - progress-routes | ravintio-implement | Table, stores, and routes |
| REQ-003 - local-fallback | ravintio-implement | Client failure paths |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 01:40 AM UTC

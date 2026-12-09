# Design - 0000003-infinite-canvas

## Feature
- Problem: facilitators cannot reach stickies past the edge of the window, so a map larger than one screen is unusable.
- Adoption mode: standard-iterative (signal: archives of 0000001 and 0000002 exist)
- Feature ID: 0000003-infinite-canvas
- Discovery: see `plan/current/discovery.md`
- Version: 0.3.0 (minor bump from 0.2.0)

## Product Layer
- User stories:
  - US-001: As a developer, I map screen points to canvas points at any pan and zoom, so that tools place stickies correctly
  - US-002: As a facilitator, I pan and zoom with a mouse, trackpad, or buttons, so that I reach every part of a large map
  - US-003: As a facilitator, I move around a map of 2,000 stickies, so that the motion stays smooth
  - US-004: As a maintainer, I run one command on a MacBook for a frame-rate report, so that I know 60 fps holds
  - US-005: As a maintainer, I see CI fail when frame time or sync latency grows over 10%, so that slow code never merges
- Acceptance criteria confirmed: 4
- Constraints: north-star stack. The view never syncs between clients.
- Integrations: none

## Architecture Layer
- Latency target: unchanged at 1 s in Playwright. Row 6 sets the 200 ms p95 target.
- Frame-rate target: mean 58 fps or more and p95 frame time 20 ms or less on a MacBook, with 2,000 stickies
- Regression target: CI median frame time and median sync latency stay within 110% of the stored baseline
- Availability target: deferred - local runs only
- Scalability target: deferred - row 6
- Security: no auth until row 5. The seed script runs in tests only and ships in no image. Data class: internal.
- Data privacy: no regulated data
- Observability: standard defaults. The suites write JSON and Markdown reports.
- Cost boundary: not constrained

## Engineering Layer
- Stack:
  - Frontend: React 19 with Vite and PixiJS 8
  - Backend: Hocuspocus on Node.js 22
  - Database, ORM, IaC, and cloud: none
  - Compute: Docker Compose
  - CI: GitHub Actions
  - Build target: local
- Components:
  - `canvas-web`: adds a pure viewport model, pan and zoom input, zoom controls, culling, and level of detail.
  - `e2e`: adds a seed script, the GPU suite, the CI suite, and the stored baseline.
- Data ownership: unchanged. `sync-server` owns canvas documents (ADR-0003). `canvas-web` owns the local view. `e2e` owns the baseline file.
- Dependency order: `canvas-web` viewport, then pan and zoom, then rendering, then the suites.
- Deployment: unchanged. CI gains a performance job.
- API versioning: not applicable

## Component Paths
- src/canvas-web/
- src/e2e/
- .github/workflows/ci.yml
- package.json
- pnpm-lock.yaml
- .gitignore
- docs/
- README.md
- product.yml

## Scope
- In: pan, zoom, zoom controls, culling, level of detail, seed script, GPU suite, CI suite and gate
- Out: shared or saved view, placing new stickies in the view, minimap, sync under injected delay (row 6)
- Deferred:
  - Keyboard pan and zoom on the canvas itself (row 11). The zoom buttons cover keyboard users now.

## Assumptions
- A median of 9 trimmed-mean runs keeps CI noise under 10% - impact if wrong: the gate needs more repeats or a wider window
- PixiJS culling and hidden text keep 2,000 stickies under 16 ms per frame on a MacBook GPU - impact if wrong: text moves to bitmap fonts

## Risks
- The CI gate fails on runner noise: likelihood medium, impact medium. Mitigation: median of 9 trimmed-mean runs, and a 1 ms floor on sync latency.
- The agent cannot run the GPU suite on a MacBook: likelihood high, impact medium. Mitigation: run it here with software rendering to prove the command and report. Mark the MacBook criterion not-verifiable.
- Pan on empty canvas conflicts with a sticky drag: likelihood medium, impact low. Mitigation: a sticky pointer-down stops the event before the stage sees it.

## Dependencies
- Upstream: 0000002-eventstorming-stickies
- Downstream: rows 6 and 11
- Approved dependencies: `@hocuspocus/provider`, `yjs`, and `@event-storming/board-model` in the `e2e` package. All three already exist in the workspace.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - viewport-model | ravintio-implement | Pure logic through the TDD loop |
| REQ-002 - pan-zoom-input | ravintio-implement | Frontend input with tests |
| REQ-003 - large-map-rendering | ravintio-implement | Scene changes with tests |
| REQ-004 - gpu-perf-suite | ravintio-implement | Playwright suite and report |
| REQ-005 - ci-perf-gate | ravintio-implement | Playwright suite, baseline, and CI job |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 09 Dec 2026 @ 03:22 AM UTC

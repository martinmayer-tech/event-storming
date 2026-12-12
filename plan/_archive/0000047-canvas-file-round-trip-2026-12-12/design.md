# Design - 0000047-canvas-file-round-trip

## Feature
- Problem: export can fail in browsers that download after the click returns. Import refuses some files that export wrote, because it compares bytes with a character limit.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000046)
- Feature ID: 0000047-canvas-file-round-trip
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.5 (patch, a fix). The product goes to 0.24.5 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a facilitator, I export a canvas in any browser and import that file again, so a canvas file always round trips.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0012
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: the byte pre-check still stops a file far over the limit before the page reads it
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: export adds the link to the document, clicks it, removes it, and revokes the URL 40 s later.
  - canvas-web: import refuses a file before the read only when it holds more than 3 bytes per allowed character. `parseCanvasJson` keeps the character check.
- Dependency order: the controls change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none. The file format stays at version 2.

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the export link and URL lifetime, the byte-aware pre-check, tests, and docs
- Out: the file format, and canvases beyond the import limits of 10000 stickies or 5 MiB characters
- Deferred: none

## Assumptions
- 40 s covers the slowest browser download start. Impact if wrong: a rare empty download on a very slow device.

## Risks
- A 15 MiB file costs memory to read before the character check: likelihood low, impact low. Mitigation: the bound stays finite, and the page frees the text after the parse.

## Dependencies
- Upstream: row 0000004 (persistence and export)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - canvas-file-round-trip | ravintio-implement | Controls change and tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 06:30 AM UTC

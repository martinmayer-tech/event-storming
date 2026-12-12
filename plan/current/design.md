# Design - 0000085-view-centre-chat-limit

## Feature
- Problem: at minimum zoom with the pan at its clamp, the view centre passes the chat coordinate limit. Chat send and list then fail with 400.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000084)
- Feature ID: 0000085-view-centre-chat-limit
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.29, and the product 0.24.40.

## Product Layer
- User stories:
  - US-001: As a person at any view the canvas allows, I send and read chat.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0080
- Integrations: the chat routes and the voice roster

## Architecture Layer
- Latency target: unchanged
- Availability target: chat works at every view
- Scalability target: unchanged
- Security: unchanged. The server check stays the authority.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / PixiJS / Vitest / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: a pure `viewCentre` in `viewport.ts` clamps each coordinate to the chat limit. `StickyScene` uses it.
- Dependency order: canvas-web, then docs.
- Data ownership: canvas-web owns the view. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/

## Scope
- In: the view centre clamp, its tests, and the docs that state it
- Out: a change to the pan or zoom limits
- Deferred: none

## Assumptions
- A person at the far edge accepts chat at the nearest valid point. Impact if wrong: chat at the very edge reads 1,000 units off centre at most.

## Risks
- The clamp hides a future change of the limits: likelihood low, impact low. Mitigation: a test drives the view to both limits.

## Dependencies
- Upstream: ADR-0035, ADR-0080
- Downstream: ChatPanel, voice
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - view-centre-chat-limit | ravintio-implement | pure function change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 9:42 PM UTC

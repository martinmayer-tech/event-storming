# Design - 0000093-progress-length-unit

## Feature
- Problem: the progress check counts UTF-16 code units, while the spec limits count code points.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000092)
- Feature ID: 0000093-progress-length-unit
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.19, and the product 0.24.48.

## Product Layer
- User stories:
  - US-001: As a client, I get the length limits the spec states.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0044, ADR-0045, ADR-0079, ADR-0097
- Integrations: the tutorial progress routes

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The 256 KiB body cap still bounds each string.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: the progress check counts the step id and event names in code points.
- Dependency order: sync-server, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none. The limits keep their numbers.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the step id and event name length checks, tests, and the docs that name the unit
- Out: sticky text, which counts UTF-16 units by ADR-0097
- Deferred: none

## Assumptions
- No client relies on the UTF-16 count. Impact if wrong: that client stores a longer name than before, still under the body cap.

## Risks
- A stored record now holds up to 128 UTF-16 units in a step id: likelihood low, impact low. Mitigation: canvas-web drops an unknown step id on load.

## Dependencies
- Upstream: ADR-0044, ADR-0045, ADR-0079, ADR-0097
- Downstream: canvas-web tutorial progress
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - progress-length-unit | ravintio-implement | input check fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 11:54 PM UTC

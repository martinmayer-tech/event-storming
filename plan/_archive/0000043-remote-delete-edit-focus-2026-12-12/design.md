# Design - 0000043-remote-delete-edit-focus

## Feature
- Problem: when another person deletes the sticky under edit, the form vanishes and focus falls to the page body. A keyboard or screen reader user loses their place with no message.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000042)
- Feature ID: 0000043-remote-delete-edit-focus
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.1 (patch, a fix). The product stays 0.24.1 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an editor, I keep my place when another person deletes the sticky I am editing. I hear what happened.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0025, ADR-0056
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: unchanged
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React, Yjs / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: when the sticky under edit leaves the list, the page clears `editingId` and announces "Another person deleted {label}".
  - canvas-web: if focus fell to the page body, it moves to the next sticky's **Edit** button, or to **Sticky text**, as a local delete does.
- Dependency order: the page change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: focus and the announcement after a remote delete of the sticky under edit, and docs
- Out: a prompt to restore the sticky, and conflict handling for edits in flight
- Deferred: none

## Assumptions
- A person who moved focus elsewhere before the delete wants it left there. Impact if wrong: focus stays where they put it.

## Risks
- The page announces a local action as remote: likelihood low, impact low. Mitigation: the form hides **Delete**, so only a remote change removes the sticky under edit.

## Dependencies
- Upstream: row 0000002 (edit, move, and delete), row 0000011 (keyboard access)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - remote-delete-edit-focus | ravintio-implement | Page change and tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 05:25 AM UTC

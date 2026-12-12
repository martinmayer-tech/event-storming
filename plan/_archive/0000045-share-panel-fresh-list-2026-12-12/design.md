# Design - 0000045-share-panel-fresh-list

## Feature
- Problem: the Share panel shows the last access list on reopen, with live buttons, until a fresh list arrives. A slow answer can also replace a newer one. An owner can act on stale access.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000044)
- Feature ID: 0000045-share-panel-fresh-list
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.24.3 (patch, a fix). The product goes to 0.24.3 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an owner, I see only the current access list in the Share panel, so I never act on stale access.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0014, ADR-0025
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: the owner never sees **Remove** or **Withdraw** for a list older than the latest server answer
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: opening the Share panel clears the access list and shows "Loading members" until the fresh list arrives.
  - canvas-web: each access request takes a generation number. Only the latest answer, with the panel open, sets the list or the error.
- Dependency order: the panel change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the access list reset on open, the loading text, late answer drops, tests, and docs
- Out: the Agents section, which already drops late answers
- Deferred: none

## Assumptions
- A short "Loading members" text costs less than a stale list. Impact if wrong: a brief flash on each open.

## Risks
- A browser test waits for the old list on reopen: likelihood low, impact low. Mitigation: the e2e specs wait for the fresh list by text.

## Dependencies
- Upstream: row 0000005 (human sign-in and canvas access)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - share-panel-fresh-list | ravintio-implement | Panel change and tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 05:58 AM UTC

# Design - 0000125-facilitator-usability-kit

## Feature
- Problem: the human has no plan or script to run usability sessions with real EventStorming facilitators.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000126)
- Feature ID: 0000125-facilitator-usability-kit
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.33. The product 0.24.78.

## Product Layer
- User stories:
  - US-001: As the human, I run a usability session from a written plan and script, so that real facilitators test the app and the tutorial.
- Acceptance criteria confirmed: 3. The plan states goals, participants, tasks, and measures. The script covers each tutorial step. A test guards the script against tutorial drift.
- Constraints: the agent never contacts participants. The kit stores no personal data.
- Integrations: the tutorial step list in canvas-web

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. Auth stays OIDC. The kit tells the human to record no names in the repo.
- Data privacy: session notes stay outside the repo. Findings enter the backlog without names.
- Observability: none
- Cost boundary: none

## Engineering Layer
- Stack: Markdown docs / TypeScript / Vitest
- Build target: node (canvas-web tests)
- Components:
  - docs: `docs/usability/test-plan.md`, `docs/usability/session-script.md`, `docs/usability/findings-template.md`.
  - canvas-web: one Vitest test reads the session script and checks that it names each `TUTORIAL_STEPS` id.
- Dependency order: the test, then the docs, then the README link.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- docs/
- README.md

## Scope
- In: the plan, the script, the findings template, the guard test, and the README link
- Out: recruiting and running sessions. The human does both.
- Deferred: fixes from real session findings. Each enters the backlog.

## Assumptions
- Five facilitators per round find most usability faults. Impact if wrong: the human runs a second round.

## Risks
- The tutorial changes and the script drifts: likelihood medium, impact low. Mitigation: the guard test fails on a missing step id.

## Dependencies
- Upstream: ADR-0038
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - facilitator-usability-kit | ravintio-implement | docs with one guard test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 16 Dec 2026 @ 09:09 PM UTC

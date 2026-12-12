# Design - 0000051-chat-spec-position-race

## Feature
- Problem: the chat and voice specs pan the far browser before its canvas scene starts. The scene drops those keys, so the far browser stays near.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000050)
- Feature ID: 0000051-chat-spec-position-race
- Discovery: see `plan/current/discovery.md`
- Version: none. e2e stays at 0.24.1, because no shipped code changes. The product stays at 0.24.6.

## Product Layer
- User stories:
  - US-001: As a maintainer, I trust a failed proximity spec to mean a product fault, so CI failures stay meaningful.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0036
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
- Stack: TypeScript / Playwright / GitHub Actions
- Build target: docker (the app ships as containers in Docker Compose)
- Components:
  - e2e tests: `open` in both specs waits until **Reset view** turns on, which marks a running scene. Each pan then lands.
- Dependency order: the spec change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `chat.spec.ts`, `voice.spec.ts`, and e2e docs
- Out: app code. A key before the scene starts stays dropped, as before.
- Deferred: none

## Assumptions
- **Reset view** turns on in the same render that sets the scene controls. Impact if wrong: a pan could still drop, and the spec fails as before.

## Risks
- Another spec pans before the scene starts: likelihood low, impact low. Mitigation: a grep for `Shift+Arrow` in `src/e2e/tests`.

## Dependencies
- Upstream: rows 0000024 (chat) and 0000025 (voice)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-spec-position-race | ravintio-implement | Test change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 07:42 AM UTC

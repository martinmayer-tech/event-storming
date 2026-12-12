# Design - 0000060-chat-seq-reset-after-restart

## Feature
- Problem: after a sync server restart, an open Chat panel drops or misorders new messages.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000059)
- Feature ID: 0000060-chat-seq-reset-after-restart
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.15, and the product 0.24.15.

## Product Layer
- User stories:
  - US-001: As a member with Chat open, I see each new message after a server restart.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0054, ADR-0070
- Integrations: the chat route and the chat push

## Architecture Layer
- Latency target: the panel shows the new message as soon as it arrives, as today
- Availability target: unchanged
- Scalability target: one extra list request per restart the panel sees
- Security: unchanged. Text still renders as text.
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / GitHub Actions
- Build target: browser (canvas-web)
- Components:
  - canvas-web: `ChatPanel` spots a server reset. A message clashes when it shares a shown `seq` but differs in `at` or sender. A message also marks a reset when its `seq` sits below the newest shown one while its `at` is later.
  - On a reset in a list page, the panel replaces its rows with the page.
  - On a reset in a push, the panel shows the push alone, then lists chat near the view centre again.
- Dependency order: the panel, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none. The chat route and push keep their shapes.

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/

## Scope
- In: `ChatPanel.tsx`, its tests, and docs
- Out: a server epoch field, which would change the API
- Deferred: none

## Assumptions
- The server clock moves forward across a restart. Impact if wrong: a push after a restart sorts with the old rows until the next catch-up.

## Risks
- A message that comes into range after a pan looks like a reset: likelihood low, impact low. Mitigation: within one server run, a lower `seq` always has an earlier `at`. A false reset only reloads the list.

## Dependencies
- Upstream: ADR-0070
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-reset | ravintio-implement | Panel change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 10:36 AM UTC

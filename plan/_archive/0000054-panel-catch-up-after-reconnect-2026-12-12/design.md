# Design - 0000054-panel-catch-up-after-reconnect

## Feature
- Problem: an open Chat or History panel misses each push sent while the canvas link is down. The gap stays until the panel closes and opens again.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000053)
- Feature ID: 0000054-panel-catch-up-after-reconnect
- Discovery: see `plan/current/discovery.md`
- Version: patch. canvas-web 0.24.9, and the product 0.24.9.

## Product Layer
- User stories:
  - US-001: As a member with the Chat panel open, I see messages sent while my link was down, so I never miss a nearby message.
  - US-002: As a member with the History panel open, I see changes made while my link was down, so the panel stays a true record.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0023, ADR-0035, ADR-0060
- Integrations: none

## Architecture Layer
- Latency target: the panel catches up within one list request after the link returns
- Availability target: unchanged
- Scalability target: one extra list request per open panel per reconnect
- Security: unchanged. The routes keep their member checks.
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / React / Vitest / Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a container in Docker Compose)
- Components:
  - canvas-web: `ChatPanel` and `HistoryPanel` take an optional `onStatus`. While open, a return to `connected` lists chat after the highest `seq` shown, or the newest history page. Each merges the rows it lacks.
- Dependency order: the chat change, the history change, then docs.
- Data ownership: none. No stored data changes.
- Deployment: unchanged
- API versioning: none. Both routes exist.

## Component Paths
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `ChatPanel.tsx`, `HistoryPanel.tsx`, their wiring in `CanvasPage.tsx`, their tests, and docs
- Out: a closed panel, which lists afresh when it opens. Server routes.
- Deferred: none

## Assumptions
- A gap holds fewer than one history page of changes, 50 entries. Impact if wrong: older missed rows stay behind **Load older**.

## Risks
- A server restart resets the chat `seq`: likelihood low, impact low. Mitigation: the route treats a cursor above the latest as 0, and `insert` skips a known `seq`.

## Dependencies
- Upstream: rows 0000009 (history), 0000024 (chat), and 0000053 (status for voice)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-catch-up | ravintio-implement | Panel change |
| REQ-002 - history-catch-up | ravintio-implement | Panel change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 08:44 AM UTC

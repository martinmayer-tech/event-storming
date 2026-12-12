# Design - 0000072-history-delete-merge

## Feature
- Problem: an update within 5 s of the same actor's delete of that sticky merges into the delete entry. History then shows a delete with new text, at a later time, and no update.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000071)
- Feature ID: 0000072-history-delete-merge
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.11, and the product 0.24.27.

## Product Layer
- User stories:
  - US-001: As a facilitator, an edit after a delete shows as its own history entry.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0028
- Integrations: the history recorder

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `LatestEntry` keeps the action. `record` merges an update only into an add or an update.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns history. No stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the merge check, its test, and docs
- Out: entries that earlier merges already rewrote
- Deferred: none

## Assumptions
- No reader relies on an update folding into a delete. Impact if wrong: none, since the folded entry was wrong.

## Risks
- The change splits entries that should merge: likelihood low, impact low. Mitigation: the existing merge tests still run.

## Dependencies
- Upstream: ADR-0028
- Downstream: canvas-web History panel, agent-mcp `get_history`
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - no-merge-into-delete | ravintio-implement | Server change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 5:58 PM UTC

# Design - 0000116-chat-seq-floor-spec

## Feature
- Problem: the OpenAPI chat schemas state that `seq` starts at 1 and an empty canvas has cursor 0. The ADR-0054 sequence floor breaks both.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000115)
- Feature ID: 0000116-chat-seq-floor-spec
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.27, and the product 0.24.71.

## Product Layer
- User stories:
  - US-001: As an API client author, I read chat `seq` and `cursor` rules in the spec that match the server.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0054
- Integrations: the OpenAPI spec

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
  - sync-server: the `ChatMessage.seq` and `ChatPage.cursor` descriptions state the sequence floor. A chat store test reads the spec and checks both against the store.
  - docs: the agent API guide and the living docs cite the change.
- Dependency order: the test, then the spec, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the two spec descriptions, a guard test, and the docs
- Out: a floor per canvas. ADR-0054 keeps one floor for the server.
- Deferred: none

## Assumptions
- No client treats `seq` 1 as the first message. Impact if wrong: that client already misreads the server.

## Risks
- The spec text drifts from the store again: likelihood low, impact low. Mitigation: the guard test reads the spec.

## Dependencies
- Upstream: ADR-0035, ADR-0054
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-seq-floor-spec | ravintio-implement | spec text fix with a guard test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:26 PM UTC

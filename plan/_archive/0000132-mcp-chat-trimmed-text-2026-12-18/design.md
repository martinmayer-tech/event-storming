# Design - 0000132-mcp-chat-trimmed-text

## Feature
- Problem: `send_chat` posts the raw text that its schema checked after a trim. Padded text the schema accepts can pass the body cap and fail.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000131)
- Feature ID: 0000132-mcp-chat-trimmed-text
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.17. The product 0.24.84.

## Product Layer
- User stories:
  - US-001: As an agent, I send a padded chat message, so that the server stores the trimmed text the schema accepted.
- Acceptance criteria confirmed: 1. `send_chat` posts the normalised text, and padded input stays under the body cap.
- Constraints: the server applies the same `normaliseChatText`, so stored text stays the same (ADR-0122).
- Integrations: none

## Architecture Layer
- Latency target: none
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The server still checks every body.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - agent-mcp: `send_chat` posts `normaliseChatText(text)` in place of the raw text.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the posted chat text, its tests, and the docs
- Out: byte caps in other tool schemas
- Deferred: none

## Assumptions
- The server normalises chat text with the same function. Impact if wrong: stored text could differ.

## Risks
- A client relies on the raw text in the request: likelihood low, impact low. Mitigation: the server stores the normalised text already.

## Dependencies
- Upstream: ADR-0098, ADR-0122, ADR-0123
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-chat-trimmed-text | ravintio-implement | one module with unit tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 18 Dec 2026 @ 02:04 AM UTC

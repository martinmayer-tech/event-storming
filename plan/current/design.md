# Design - 0000106-chat-crlf-line-break

## Feature
- Problem: chat refuses a CRLF or CR line break, though the docs allow a line break.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000105)
- Feature ID: 0000106-chat-crlf-line-break
- Discovery: see `plan/current/discovery.md`
- Version: patch. board-model 0.16.7, and the product 0.24.61.

## Product Layer
- User stories:
  - US-001: As an agent or API client, I send chat with CRLF line breaks, and readers see line breaks.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0079
- Integrations: the chat route, the chat panel, and MCP `send_chat`

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. Every other control character still gets 400.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node / Vitest / GitHub Actions
- Build target: library (board-model)
- Components:
  - board-model: `normaliseChatText` turns CRLF and lone CR into LF before the trim and the checks. The 500 code point cap counts the result.
- Dependency order: board-model, then docs.
- Data ownership: chat stays in memory. Stored text holds LF only.
- Deployment: unchanged
- API versioning: none. A request that got 400 now gets 201.

## Component Paths
- src/board-model/
- src/sync-server/docs/
- src/agent-mcp/docs/
- docs/

## Scope
- In: the chat text normaliser, its test, and the docs that state the line break rule
- Out: sticky text and notes, which have their own rules
- Deferred: none

## Assumptions
- No client relies on a 400 for a CR. Impact if wrong: that client sees 201.

## Risks
- A reader receives a CR from an older server: likelihood low, impact low. Mitigation: servers and clients ship together.

## Dependencies
- Upstream: ADR-0035
- Downstream: sync-server, canvas-web, agent-mcp read the function
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-crlf-line-break | ravintio-implement | shared check fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 03:11 AM UTC

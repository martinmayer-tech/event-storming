# Design - 0000107-mcp-send-chat-check

## Feature
- Problem: MCP `send_chat` checks raw text, so it refuses CRLF text the server takes and sends bad text the server refuses.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000106)
- Feature ID: 0000107-mcp-send-chat-check
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.11, and the product 0.24.62.

## Product Layer
- User stories:
  - US-001: As an MCP agent, I get the server's chat rule before any request.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0079, ADR-0122
- Integrations: MCP `send_chat`

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node / MCP SDK / Zod / Vitest / GitHub Actions
- Build target: library (agent-mcp)
- Components:
  - agent-mcp: the `send_chat` text schema refines with `normaliseChatText(value) !== null` from board-model.
- Dependency order: agent-mcp, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the `send_chat` schema, its tests, and the docs that state its rule
- Out: other tools
- Deferred: none

## Assumptions
- The tool sends the raw text, and the server normalises it. Impact if wrong: none, since both run one function.

## Risks
- The schema message hides which rule failed: likelihood medium, impact low. Mitigation: the message lists every rule.

## Dependencies
- Upstream: ADR-0122
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-send-chat-check | ravintio-implement | schema fix |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 03:27 AM UTC

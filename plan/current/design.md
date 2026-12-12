# Design - 0000063-text-length-code-points

## Feature
- Problem: the MCP chat tool counts untrimmed text, and the agent name field counts UTF-16 units. Both refuse text the server accepts.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000062)
- Feature ID: 0000063-text-length-code-points
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.4, canvas-web 0.24.18, and the product 0.24.18.

## Product Layer
- User stories:
  - US-001: As an agent, I can send any chat text the server accepts, emoji included.
  - US-002: As an owner, I can name an agent with up to 64 characters, emoji included.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0035, ADR-0019, ADR-0053
- Integrations: the chat and agent token routes, unchanged

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. The server checks stay the final word.
- Data privacy: unchanged
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / React / Vitest / GitHub Actions
- Build target: node (agent-mcp) and browser (canvas-web)
- Components:
  - agent-mcp: `send_chat` counts code points after a trim, as `normaliseChatText` does.
  - canvas-web: the **Agent name** field drops `maxLength`. **Add agent** counts the trimmed name in code points and shows an error past 64.
- Dependency order: agent-mcp and canvas-web, then docs.
- Data ownership: unchanged
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- src/canvas-web/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: `chat.ts` in agent-mcp, `SharePanel.tsx`, their tests, and docs
- Out: sticky text and note limits, which agree on every side
- Deferred: none

## Assumptions
- No client relies on the MCP schema `maxLength` of `send_chat`. Impact if wrong: a client sends a long text, and the server refuses it.

## Risks
- A text over the limit now reaches the server from MCP: likelihood low, impact low. Mitigation: the tool refuses it first.

## Dependencies
- Upstream: ADR-0035, ADR-0019, ADR-0053
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-chat-code-points | ravintio-implement | Schema change |
| REQ-002 - agent-name-code-points | ravintio-implement | Form change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 3:04 PM UTC

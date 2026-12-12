# Design - 0000082-chat-body-cap

## Feature
- Problem: the chat route refuses a valid 500-code-point message when the client escapes it as `\uXXXX`, since the body passes 4096 bytes.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000081)
- Feature ID: 0000082-chat-body-cap
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.12, and the product 0.24.37.

## Product Layer
- User stories:
  - US-001: As a chat client that escapes every character, I post any message the text rule allows.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0029, ADR-0079
- Integrations: the chat route

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: the cap stays bounded at 8192 bytes, as on the sticky routes.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `MAX_CHAT_BODY_BYTES` rises to 8192. The OpenAPI text and the interface contract state the new cap.
- Dependency order: sync-server, then docs.
- Data ownership: chat stays in sync-server memory. No stored-data change.
- Deployment: unchanged
- API versioning: none. Every body the server accepted still passes.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the chat body cap, its tests, and the docs that state it
- Out: the other 4096-byte routes, whose bodies hold no long text
- Deferred: none

## Assumptions
- No client relies on a 4096-byte refusal for chat. Impact if wrong: none, since the text rule still refuses long text.

## Risks
- A larger body costs more memory per request: likelihood low, impact low. Mitigation: 8192 bytes matches the sticky routes.

## Dependencies
- Upstream: ADR-0029, ADR-0079
- Downstream: chat clients and the MCP chat tool
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-body-cap | ravintio-implement | route constant change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 8:44 PM UTC

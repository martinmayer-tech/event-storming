# Design - 0000037-mcp-request-timeout

## Feature
- Problem: the MCP API client calls `fetch` with no time limit. A stalled sync server holds an agent tool call open with no end.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000036)
- Feature ID: 0000037-mcp-request-timeout
- Discovery: see `plan/current/discovery.md`
- Version: agent-mcp 0.16.2 (patch). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As an agent, I get a tool error within 30 s when the sync server stalls, so that I can retry or report it
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0022, ADR-0034
- Integrations: the sync-server REST routes, unchanged

## Architecture Layer
- Latency target: a stalled call ends after 30 s.
- Availability target: unchanged
- Scalability target: not constrained
- Security: the error carries no token and no cause.
- Data privacy: unchanged
- Observability: the tool error log line names `0 timeout`.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js / Vitest / GitHub Actions
- Build target: local (the MCP server runs as a stdio process on the agent host)
- Components:
  - agent-mcp: `createApiClient` passes `AbortSignal.timeout(timeoutMs)` to each `fetch`, and to the body read. `timeoutMs` defaults to 30,000.
  - agent-mcp: a timeout maps to `ApiError(0, "timeout")`. Any other failure keeps `0 unreachable`.
- Dependency order: the client, then docs.
- Data ownership: no data.
- Deployment: unchanged
- API versioning: a new tool error code, `0 timeout`.

## Component Paths
- src/agent-mcp/
- docs/
- product.yml

## Scope
- In: the request timeout, its error code, and docs
- Out: a setting for the timeout, and retries
- Deferred: none

## Assumptions
- No REST call of the agent API needs more than 30 s on a working server. Impact if wrong: a slow 5 MiB import fails with `0 timeout`.

## Risks
- A slow but working import passes 30 s: likelihood low, impact low. Mitigation: the agent sees `0 timeout` and can retry, and import skips stickies it already holds.

## Dependencies
- Upstream: row 0000008 (MCP server)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - request-timeout | ravintio-implement | API client timeout and its test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 03:43 AM UTC

# Design - 0000115-mcp-url-query-fragment

## Feature
- Problem: the MCP config accepts a base URL with a query, a fragment, or user info. A fragment stops the process with a stack trace, and the others break every tool.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000114)
- Feature ID: 0000115-mcp-url-query-fragment
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.14, and the product 0.24.70.

## Product Layer
- User stories:
  - US-001: As an agent operator, I get the one-line config error for a base URL the client cannot use.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0048
- Integrations: the MCP config parser

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: user info never reaches a request URL
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (agent-mcp)
- Components:
  - agent-mcp: `urlSchema` refuses a `?`, a `#`, or user info, so `EVENT_STORMING_URL` and `EVENT_STORMING_OIDC_ISSUER` fail with the one-line config error.
  - docs: the MCP guide and the agent-mcp contract state the rule.
- Dependency order: the test, then the schema, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the URL schema, its tests, and the docs
- Out: base URLs with a path prefix, which work today
- Deferred: none

## Assumptions
- No operator sets a query or user info on purpose. Impact if wrong: that operator gets the config error and drops the part.

## Risks
- An operator config with a bare trailing `#` stops at start: likelihood low, impact low. Mitigation: the error names the variable.

## Dependencies
- Upstream: ADR-0048
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-url-query-fragment | ravintio-implement | config schema fix with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:10 PM UTC

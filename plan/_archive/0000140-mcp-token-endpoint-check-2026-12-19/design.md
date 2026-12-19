# Design - 0000140-mcp-token-endpoint-check

## Feature
- Problem: a wrong discovery document or a redirect can send the refresh token in clear text.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000140-mcp-token-endpoint-check
- Discovery: see `plan/current/discovery.md`
- Version: patch. agent-mcp 0.16.18. The product 0.24.92.

## Product Layer
- User stories:
  - US-001: As an agent operator, I want the refresh token to travel over HTTPS only, so that nobody on the network can read it.
- Acceptance criteria confirmed: 2. The process sends the refresh token to an `https` or loopback address only, and follows no redirect.
- Constraints: local providers on a loopback host keep working. The log events keep their names.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: stops the refresh token from leaving over plain HTTP
- Data privacy: unchanged
- Observability: `token-renewal-failed` gains a `problem` field for this case
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: OIDC discovery
- Components:
  - agent-mcp: the token source and the shared URL rule.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: the endpoint check, the redirect rule, their tests, and the docs
- Out: A check that the token endpoint shares the host of the issuer
- Deferred: none

## Assumptions
- No provider needs a redirect for its discovery document or its token endpoint. Impact if wrong: Renewal fails, and the log names the problem.

## Risks
- A provider answers discovery with a redirect: likelihood low, impact medium. Mitigation: The log shows `token-renewal-failed` with status 0, and the guide tells the operator to set the final issuer

## Dependencies
- Upstream: ADR-0034, ADR-0074, ADR-0131
- Downstream: none
- Approved dependencies: none

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-token-endpoint-check | ravintio-implement | one module with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 11:15 p.m. UTC

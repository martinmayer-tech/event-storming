# Design - 0000101-token-rate-limit-doc

## Feature
- Problem: the agent guide and README say agent tokens meet no rate limit, but chat limits each one.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000100)
- Feature ID: 0000101-token-rate-limit-doc
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.4, and the product 0.24.56.

## Product Layer
- User stories:
  - US-001: As an agent author, I read the real rate limit on agent tokens, so my agent handles 429.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0075
- Integrations: the agent guide and README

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
- Build target: node (e2e repo guard)
- Components:
  - e2e: a repo guard checks the agent docs against the chat limit constants.
  - docs: the agent guide and README state the chat limit as the only one per token.
- Dependency order: the guard, then docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/e2e/
- docs/
- README.md

## Scope
- In: the two sentences and a guard test
- Out: the chat limit itself, which stays as it is
- Deferred: none

## Assumptions
- No other route limits agent tokens. Impact if wrong: the docs omit a limit.

## Risks
- The guard reads constants with a pattern: likelihood low, impact low. Mitigation: it fails when the pattern finds nothing.

## Dependencies
- Upstream: ADR-0035, ADR-0075
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - token-rate-limit-doc | ravintio-implement | doc fix with a guard |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 02:00 AM UTC

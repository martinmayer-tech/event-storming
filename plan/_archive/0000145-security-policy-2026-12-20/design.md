# Design - 0000145-security-policy

## Feature
- Problem: a finder has no private way to report a weakness.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000145-security-policy
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.15. The product 0.24.97.

## Product Layer
- User stories:
  - US-001: As a person who finds a weakness, I want a private way to report it, so that nobody can use it before the fix.
- Acceptance criteria confirmed: 2. Reports and open weaknesses stay private until a fix merges.
- Constraints: the repository stays public, and the old entries stay.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: adds a private route for reports
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - e2e: a test for the policy.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- SECURITY.md
- README.md
- src/e2e/

## Scope
- In: the policy, the README link, and the GitHub setting
- Out: Dependabot, secret scanning, and the old entries
- Deferred: none

## Assumptions
- Maintainers read the policy before they file a weakness. Impact if wrong: An entry could name an open weakness in public.

## Risks
- Someone files an open weakness in public: likelihood medium, impact medium. Mitigation: The policy states the rule and the README links to it

## Dependencies
- Upstream: ADR-0150 to ADR-0158
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - security-policy | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 05:15 a.m. UTC

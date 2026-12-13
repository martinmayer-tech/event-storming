# Design - 0000114-agent-name-email-refused

## Feature
- Problem: an agent token name may hold an email address, and presence, chat, and history then show it to every member.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000113)
- Feature ID: 0000114-agent-name-email-refused
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.26, and the product 0.24.69.

## Product Layer
- User stories:
  - US-001: As a canvas member, I never see an email address as an agent name.
- Acceptance criteria confirmed: 1 criterion at brief level. P1 expands the story.
- Constraints: ADR-0023, ADR-0086
- Integrations: the agent token store and the caller resolver

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: no answer shows an agent name that holds `@`
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: token issue refuses a name that holds `@` with 400 `invalid-body`. The caller resolver shows "Agent " plus the first 8 characters of the token id for a stored name that holds `@`.
  - docs: the sync-server contract, the OpenAPI spec, the agent API guide, and the API index state the rule.
- Dependency order: the test, then the store and resolver, then docs.
- Data ownership: no stored data changes. Stored names keep their value.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: the issue check, the caller resolver, their tests, and the docs
- Out: the owner's token list, which shows each stored name to the owner who chose it
- Deferred: none

## Assumptions
- No client issues agent tokens with `@` in the name on purpose. Impact if wrong: that client gets 400 and picks another name.

## Risks
- A stored token whose name holds `@` changes its display name: likelihood low, impact low. Mitigation: the fallback keeps the token id prefix.

## Dependencies
- Upstream: ADR-0023, ADR-0086
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - agent-name-email-refused | ravintio-implement | input check and resolver fix with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 13 Dec 2026 @ 01:54 PM UTC

# Design - 0000146-claude-attribution-settings

## Feature
- Problem: the agent adds lines that the commit check refuses.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000146-claude-attribution-settings
- Discovery: see `plan/current/discovery.md`
- Version: patch. e2e 0.24.16. The product 0.24.98.

## Product Layer
- User stories:
  - US-001: As a maintainer, I want the agent to leave out attribution lines, so that its commits pass the check.
- Acceptance criteria confirmed: 2. Agent commits pass the check with no manual step.
- Constraints: the commit check stays as it is.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - e2e: a test for the settings.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- .claude/settings.json
- .gitignore
- src/e2e/

## Scope
- In: the settings file, the ignore rules, and a test
- Out: The commit check and the settings of each person
- Deferred: none

## Assumptions
- Claude Code keeps the names of its attribution settings. Impact if wrong: The lines return, and the commit check refuses them.

## Risks
- Someone commits a local settings file: likelihood low, impact medium. Mitigation: Git ignores every other file in the folder, and a test proves it

## Dependencies
- Upstream: ADR-0158
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - claude-attribution-settings | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 05:27 a.m. UTC

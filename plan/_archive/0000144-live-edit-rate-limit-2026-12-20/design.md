# Design - 0000144-live-edit-rate-limit

## Feature
- Problem: one editor can send live edits with no limit.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000144-live-edit-rate-limit
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.36. The product 0.24.96.

## Product Layer
- User stories:
  - US-001: As a canvas member, I want one fast sender to slow down, so that my own edits stay quick.
- Acceptance criteria confirmed: 3. One fast sender cannot slow a canvas for others.
- Constraints: every message arrives, and normal use never meets the limit.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: closes a gap
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: node
- Components:
  - sync-server: a pace for live messages.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: live messages over Hocuspocus, the log line, and the docs
- Out: Event streams, and a limit shared by several server processes
- Deferred: none

## Assumptions
- A person never sends more than 200 live messages a second for more than 5 s. Impact if wrong: Their edits arrive late, and all arrive.

## Risks
- A large offline edit waits: likelihood low, impact low. Mitigation: It travels as one message, and 16 MiB pass at once
- A wait blocks a server stop: likelihood low, impact high. Mitigation: A close ends each wait, and a test stops a server during a flood

## Dependencies
- Upstream: ADR-0020, ADR-0087, ADR-0150, ADR-0151
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - live-edit-rate-limit | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 20 Dec 2026 @ 04:51 a.m. UTC

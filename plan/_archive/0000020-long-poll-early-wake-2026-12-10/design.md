# Design - 0000020-long-poll-early-wake

## Feature
- Problem: the `get_changes` long poll can return a fraction of a millisecond before `waitMs`, so a test fails about 1 run in 3.
- Adoption mode: standard-iterative (signal: archive of 0000019 exists)
- Feature ID: 0000020-long-poll-early-wake
- Discovery: see `plan/current/discovery.md`
- Version: 0.13.1 (patch, no interface change)

## Product Layer
- User stories:
  - US-001: As an agent author, I rely on a quiet long poll that lasts the full `waitMs`, so that my poll loop paces itself.
- Acceptance criteria confirmed: 2
  - AC-1: with no event, `get_changes` with `waitMs` returns no earlier than `waitMs` after the wait starts.
  - AC-2: an event, access loss, or `close` still ends the wait at once.
- Constraints: ADR-0022, ADR-0024
- Integrations: none

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: no change
- Data privacy: no regulated data
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, Vitest
- Components: `agent-mcp` owns the change feed
- Data ownership: no change
- Deployment: no change
- API versioning: no change

## Component Paths
- src/agent-mcp/
- docs/

## Scope
- In: a deadline check in `wait`, a unit test with an early timer, and the agent-mcp docs
- Out: the test bounds, `MAX_WAIT_MS`, other timers
- Deferred: none

## Assumptions
- A Node timer fires early by under 1 ms. Impact if wrong: the re-arm still covers any early fire.

## Risks
- A re-arm loop could spin if the clock stalls: likelihood low, impact low. Each re-arm waits at least 1 ms.

## Dependencies
- Upstream: PR #17
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - long-poll-deadline | ravintio-implement | One function change with a unit test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 11:01 PM UTC

# Design - 0000019-sticky-body-cap

## Feature
- Problem: a valid sticky with full text and a full note, sent as escaped JSON, exceeds the 4,096-byte body cap and gets 400.
- Adoption mode: standard-iterative (signal: archive of 0000018 exists)
- Feature ID: 0000019-sticky-body-cap
- Discovery: see `plan/current/discovery.md`
- Version: 0.13.0 (minor, the agent API accepts larger sticky bodies)

## Product Layer
- User stories:
  - US-001: As an agent author in any language, I send a full sticky as escaped JSON, so that the server accepts every valid sticky.
- Acceptance criteria confirmed: 3
  - AC-1: a sticky with 500 text and 500 note characters, each escaped as `\uXXXX`, gets 201 on `POST` and 200 on `PATCH`.
  - AC-2: a sticky body over 8,192 bytes gets 400 `body-too-large` and stores nothing.
  - AC-3: other JSON routes keep the 4,096-byte cap.
- Constraints: ADR-0021, ADR-0024
- Integrations: agent-mcp sends sticky bodies through the same routes

## Architecture Layer
- Latency target: not applicable
- Availability target: not applicable
- Scalability target: not applicable
- Security: the server still validates every field. The read cap stays 8,192 bytes, so a body read stays small.
- Data privacy: no regulated data
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, Node.js, Vitest
- Components: `sync-server` reads and validates sticky bodies
- Data ownership: no change
- Deployment: no change
- API versioning: `/api/v1` stays. A larger limit breaks no client.

## Component Paths
- src/sync-server/
- docs/

## Scope
- In: an 8,192-byte cap for the two sticky write routes, tests, and the API docs
- Out: other routes, the field limits, the import cap
- Deferred: none

## Assumptions
- JSON escapes one UTF-16 code unit as at most 6 bytes. Impact if wrong: a body could still exceed 8,192 bytes.

## Risks
- A larger body costs more server memory per request: likelihood low, impact low. 8,192 bytes per request is small.

## Dependencies
- Upstream: PR #16
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - sticky-body-cap | ravintio-implement | One reader change with integration tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 10:39 PM UTC

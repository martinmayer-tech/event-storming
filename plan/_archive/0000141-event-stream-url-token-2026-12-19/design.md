# Design - 0000141-event-stream-url-token

## Feature
- Problem: a token in the URL of the event stream can end in the log of any proxy on the way.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000141-event-stream-url-token
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.33. The product 0.24.93.

## Product Layer
- User stories:
  - US-001: As a canvas owner, I want agent tokens kept out of URLs, so that a proxy log cannot give access to my canvas.
- Acceptance criteria confirmed: 2. The event stream ignores a token in the URL and offers browsers a header instead.
- Constraints: clients that send the `Authorization` header need no change.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: removes the one place where a token travels in a URL
- Data privacy: unchanged
- Observability: unchanged. A refused token gets 401 `invalid-token`.
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript / Vitest
- Build target: ws subprotocols
- Components:
  - sync-server: the event stream.
- Dependency order: the test, then the fix, then the docs.
- Data ownership: no stored data changes.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/sync-server/
- docs/agent-api.md
- docs/

## Scope
- In: the token source of the event stream, its tests, and the docs
- Out: The Hocuspocus socket, which sends the token in a message
- Deferred: none

## Assumptions
- A client outside this repository that uses `?token=` can change to a header. Impact if wrong: That client gets 401 until it changes.

## Risks
- An outside client still sends `?token=`: likelihood medium, impact medium. Mitigation: The server answers 401, and the agent guide shows both other ways
- The answer echoes the token as a subprotocol: likelihood low, impact medium. Mitigation: A test reads the chosen subprotocol

## Dependencies
- Upstream: ADR-0019, ADR-0021
- Downstream: none
- Approved dependencies: none

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - event-stream-url-token | ravintio-implement | one module with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 19 Dec 2026 @ 11:34 p.m. UTC

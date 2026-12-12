# Design - 0000065-nul-text-refused

## Feature
- Problem: PostgreSQL text and jsonb refuse U+0000. A sticky whose text holds one loses every history entry. A progress body with one gets 500.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000064)
- Feature ID: 0000065-nul-text-refused
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.6, and the product 0.24.20.

## Product Layer
- User stories:
  - US-001: As a participant, I see history for a sticky even when its text holds a NUL character.
  - US-002: As an API client, a progress body that holds a NUL character gets 400 `invalid-body`, not 500.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0044, ADR-0045
- Integrations: the history feed and `PUT /tutorial-progress`

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: tighter. A body that the store cannot hold fails at validation.
- Data privacy: unchanged. The excerpt keeps its 80 code point cap.
- Observability: fewer `history-write-failed` lines
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `excerptOf` swaps each U+0000 for U+FFFD. `isProgressRecord` refuses a body with U+0000 in any string or key.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns `canvas_history` and `tutorial_progress`. The sticky document stays as it is.
- Deployment: unchanged
- API versioning: none. The routes keep their shapes and error codes.

## Component Paths
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the excerpt swap, the progress check, their tests, and docs
- Out: refusing U+0000 in sticky text. The browser writes text through Yjs, and a refusal would break typing and older canvases.
- Deferred: none

## Assumptions
- Readers accept U+FFFD in an excerpt for a character that no one can see. Impact if wrong: a cosmetic mark in the history panel.

## Risks
- Another text column takes sticky text later: likelihood low, impact medium. Mitigation: the ADR names the rule.

## Dependencies
- Upstream: ADR-0044, ADR-0045
- Downstream: the history panel and the tutorial panel
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - nul-history-excerpt | ravintio-implement | Server change |
| REQ-002 - nul-progress-body | ravintio-implement | Server check change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 3:53 PM UTC

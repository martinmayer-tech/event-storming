# Design - 0000070-blank-agent-name

## Feature
- Problem: the server accepts an agent name with no visible character. Presence and chat then show a blank name, while history shows the fallback.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000069)
- Feature ID: 0000070-blank-agent-name
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.9, and the product 0.24.25.

## Product Layer
- User stories:
  - US-001: As an owner, a name with no visible character gets refused, so each panel shows a name I chose.
- Acceptance criteria confirmed: 2 criteria at brief level. P1 expands the story.
- Constraints: ADR-0019, ADR-0023, ADR-0079
- Integrations: the agent token create route

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: unchanged. A refused name issues no token.
- Data privacy: unchanged
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `checkInput` also needs one visible character in the name. Whitespace, separators, format characters, combining marks, and the Hangul and Braille blank characters do not count.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns agent tokens. No stored data changes.
- Deployment: unchanged
- API versioning: none. The route keeps its shape and its `invalid-body` answer.

## Component Paths
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the visible-character check, its tests, and docs
- Out: tokens already stored with a blank name. They keep working until they expire or the owner revokes them.
- Deferred: none

## Assumptions
- No real agent name relies on invisible characters alone. Impact if wrong: the owner picks another name.

## Risks
- The check refuses a real script: likelihood low, impact medium. Mitigation: letters, digits, symbols, and punctuation in every script count as visible, and a test issues names in several scripts.

## Dependencies
- Upstream: ADR-0019, ADR-0023, ADR-0079
- Downstream: canvas-web Share panel, presence, chat
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - visible-agent-name | ravintio-implement | Server change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 5:21 PM UTC

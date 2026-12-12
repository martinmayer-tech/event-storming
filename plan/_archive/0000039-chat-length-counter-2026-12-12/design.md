# Design - 0000039-chat-length-counter

## Feature
- Problem: the chat field shows no length. A person learns that a message is too long only after they press Send.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000038)
- Feature ID: 0000039-chat-length-counter
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.23.3 (patch). The product stays 0.24.0 under `max-component-version`.

## Product Layer
- User stories:
  - US-001: As a person writing a chat message, I see how many characters stay free. I can then fit the message before I send it.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the story.
- Constraints: ADR-0035, ADR-0025
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: not constrained
- Security: unchanged. The server keeps its own check.
- Data privacy: unchanged
- Observability: not constrained
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React / Vitest, Playwright / GitHub Actions
- Build target: docker (canvas-web ships as a static bundle in Docker Compose)
- Components:
  - canvas-web: `ChatPanel` shows "N characters left" under the field. It counts code points after a trim, with the board-model limit.
  - canvas-web: past the limit, the counter reads "N characters over", and the field sets `aria-invalid`.
  - canvas-web: the field's `aria-describedby` names the note, the counter, and any error.
- Dependency order: the panel, then docs.
- Data ownership: no data.
- Deployment: unchanged
- API versioning: none

## Component Paths
- src/canvas-web/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)
- docs/
- product.yml

## Scope
- In: the counter, the invalid state, the error link, and docs
- Out: a hard `maxLength` on the field, and a change to the server check
- Deferred: none

## Assumptions
- A counter outside a live region is enough. A screen reader reads it with the field. Impact if wrong: a screen reader user hears the count only on focus.

## Risks
- The counter disagrees with the server for a text with control characters: likelihood low, impact low. Mitigation: the send check still runs `normaliseChatText`, and the error stays.

## Dependencies
- Upstream: row 0000024 (proximity chat)
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - chat-length-counter | ravintio-implement | Panel change and its tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 04:17 AM UTC

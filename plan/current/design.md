# Design - 0000231-touch-cursor-centre

## Feature
- Problem: on a phone, the shared cursor jumps with each touch and hides after each tap, so it tells others nothing. One person also shows under two names: a first name on the voice icon and a username everywhere else.
- Adoption mode: standard-iterative (source in `src/` beside `plan/_archive/`)
- Track: light
- Feature ID: 0000231-touch-cursor-centre, with 0000232-one-name-per-person in the same bundle
- Version: 0.65.0 (minor, from 0.64.0)
- Discovery: see `plan/current/discovery.md`

## Product Layer
- User stories:
  - US-001: As a person on a phone, I want others to see my cursor at the centre of my view. Then they know where I look.
  - US-002: As a person with a mouse or a pen, I want my cursor to work as before. That holds on a laptop with a touch screen too.
  - US-003: As a person on a board, I want each person to show under their username everywhere, so that I know who is who.
  - US-004: As a person on a board, I want the avatar tooltip to show the first and last name. Then I can tell who a username is.
- Constraints: the subject id stays the key for every name, so renames from ADR-0234 still follow.
- Integrations: none

## Architecture Layer
- Latency target: the centre cursor goes out through the existing awareness pacer, at no higher rate than a mouse.
- Availability target: not constrained
- Scalability target: not constrained
- Security: names still come from verified claims only (ADR-0023). A full name that holds `@` or no letter never shows.
- Data privacy: the awareness user carries the full name in place of the first name. Only people on the board see awareness, as with the first name today. Agents never see it.
- Observability: none
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript, React with Vite, PixiJS 8, Hocuspocus, Vitest, Playwright.
- Components: canvas-web, board-model, and sync-server.
- Data ownership: no stored data changes. The full name rides the connection context and awareness only.
- Deployment: no change. The next update of the live server carries it.
- API versioning: the awareness user field `firstName` becomes `fullName`. Server and page ship together, and an old page ignores the new field.

## Design decisions
- A touch-only device is one where `(any-pointer: fine)` does not match and `(pointer: coarse)` does (ADR-0238).
- A pointer event of type `touch` never moves or clears the cursor, on any device.
- On a touch-only device the page shares the board point at the centre of the visible canvas. The visible canvas is the canvas rectangle cut by `window.visualViewport`, so the on-screen keyboard counts. It sends on scene start, after each view change, and on each visual viewport resize.
- Mouse and pen pointers keep today's cursor, with `pointerleave` clearing it.
- The voice icon shows the username (ADR-0239). A username longer than 20 code points shows cut with an ellipsis under the icon.
- The server builds `fullName` from the verified `given_name` and `family_name` claims, trimmed, at most 64 code points. It goes out in the self message and the awareness user.
- The top-bar avatar tooltip reads `username (First Last)` when the page knows a full name, and the username alone otherwise.
- Mentions do not exist yet. Rows 0000250 and 0000251 will name people by username.

## Component Paths
- src/canvas-web/
- src/board-model/
- src/sync-server/
- src/agent-mcp/
- src/e2e/
- docs/
- plan/
- README.md
- CHANGELOG.md
- product.yml

## Scope
- In: the touch cursor, the username on voice icons, and the full-name tooltip on the top-bar avatars.
- Out: a cursor for a person in a side panel on a phone, and the Share panel member list, which lists email addresses for invites.
- Deferred: nothing deferred.

## Assumptions
- Keycloak puts `given_name` and `family_name` in the access token through the profile scope - impact if wrong: no tooltip shows a full name. The realm test checks the claims.

## Risks
- A hybrid device that reports `(pointer: coarse)` as primary and a fine pointer as well shares the mouse cursor and ignores touches. Likelihood low, impact low.
- A page at 0.64.0 talking to a server at 0.65.0 would show the username on the voice icon too. Impact none.

## Dependencies
- Upstream: none
- Downstream: none
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - touch-centre-cursor | ravintio-orchestrator (light run) | one component, pointer input |
| REQ-002 - mouse-cursor-unchanged | ravintio-orchestrator (light run) | one component, pointer input |
| REQ-003 - username-everywhere | ravintio-orchestrator (light run) | name field across three components |
| REQ-004 - full-name-tooltip | ravintio-orchestrator (light run) | name field across three components |

## Repo Instructions
None

## Confirmation

Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 02 Jan 2027 @ 06:23 AM UTC

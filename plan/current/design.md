# Design - 0000154-editor-invites

## Feature
- Problem: only the owner of a board can invite people, so an editor has to ask the owner each time.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000154-editor-invites
- Discovery: see `plan/current/discovery.md`
- Version: sync-server minor, to 0.20.0. canvas-web 0.24.38. The product 0.24.105.

## Product Layer
- User stories:
  - US-001: As an editor of a board, I want to invite a person as editor or viewer, so that I can bring in the people the board needs.
- Acceptance criteria confirmed: 4. See `requirements/req-001-editor-invites.md`.
- Constraints: only the owner changes a role, withdraws an invite, or removes a member.
- Integrations: none

## Architecture Layer
- Latency target: unchanged
- Availability target: unchanged
- Scalability target: unchanged
- Security: an editor's invite never changes an existing member or invite. The store checks this inside the same transaction as the insert.
- Data privacy: unchanged. Members already see the member list.
- Observability: the `invite-added` log line names the actor, as before
- Cost boundary: none

## Engineering Layer
- Stack: TypeScript on Node.js, React, and PostgreSQL
- Build target: node and the browser
- Components:
  - sync-server: the invite rule, and a new-only mode for `putInvite` in both access stores.
  - canvas-web: the **Share** panel shows the invite form to editors.
- Dependency order: the stores, the route, then the panel.
- Data ownership: unchanged
- Deployment: none
- API versioning: unchanged. The route keeps its path and adds two error codes.

## Scope
- In: editor invites on the API and in the **Share** panel
- Out: the admin page and mail set-up. Later rows hold them.
- Deferred: none

## Assumptions
- An editor who sends an invite for an email already on the board means no change. Impact if wrong: the editor sees 409 `already-shared` and asks the owner.

## Risks
- An editor raises a viewer to editor through an invite: likelihood medium, impact medium. Mitigation: the new-only mode refuses any email that matches a member or an invite
- Two invites race: likelihood low, impact low. Mitigation: PostgreSQL decides inside one transaction that locks the canvas row

## Dependencies
- Upstream: ADR-0014, ADR-0015, ADR-0084
- Downstream: 0000155
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - editor-invites | ravintio-implement | two components with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 25 Dec 2026 @ 09:31 UTC

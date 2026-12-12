# Design - 0000069-owner-email-refresh

## Feature
- Problem: an owner who claimed a canvas before verifying their email keeps a member row with no email. They can then invite their own address, and the list shows no email for them.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000068)
- Feature ID: 0000069-owner-email-refresh
- Discovery: see `plan/current/discovery.md`
- Version: patch. sync-server 0.18.8, and the product 0.24.24.

## Product Layer
- User stories:
  - US-001: As an owner, an invite to my own verified address gets 409 `is-owner`.
  - US-002: As a member, my row shows the verified email of my latest sign-in.
- Acceptance criteria confirmed: 3 criteria at brief level. P1 expands the stories.
- Constraints: ADR-0014, ADR-0084
- Integrations: the invite route and the Yjs connect path

## Architecture Layer
- Latency target: unchanged. The update runs only when the stored email differs.
- Availability target: unchanged
- Scalability target: unchanged
- Security: an email updates only from a verified token. An unverified token never clears or changes it.
- Data privacy: unchanged. The row holds the same kind of value.
- Observability: unchanged
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript / Node.js / Vitest / GitHub Actions
- Build target: node (sync-server)
- Components:
  - sync-server: `resolveRole` updates a member's stored email to the verified email when they differ. `verifiedEmail` drops an address over 254 characters. The invite route refuses the caller's own verified email with 409 `is-owner`.
- Dependency order: sync-server, then docs.
- Data ownership: sync-server owns membership. The update writes an existing column, with no schema change.
- Deployment: unchanged
- API versioning: none. The routes keep their shapes.

## Component Paths
- src/sync-server/
- docs/
- src/e2e/tests-verify/ (scratch browser verification in P3, deleted before ship)

## Scope
- In: the email refresh, the self-invite refusal, the length guard, their tests, and docs
- Out: email uniqueness across members, which Keycloak enforces
- Deferred: none

## Assumptions
- Keycloak keeps one verified email per account. Impact if wrong: two member rows could share an email, and an invite matches the first.

## Risks
- A refresh write fails and refuses the connection: likelihood low, impact medium. Mitigation: the length guard keeps the value inside the column check.

## Dependencies
- Upstream: ADR-0014, ADR-0084
- Downstream: canvas-web Share panel
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - own-email-refused | ravintio-implement | Server change |
| REQ-002 - member-email-refresh | ravintio-implement | Server change |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 12 Dec 2026 @ 5:05 PM UTC

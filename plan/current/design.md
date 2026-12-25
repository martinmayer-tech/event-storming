# Design - 0000155-admin-centre

## Feature
- Problem: Owners and Admins can manage the team only through the API.
- Adoption mode: standard-iterative (signal: archives of earlier features)
- Feature ID: 0000155-admin-centre
- Discovery: see `plan/current/discovery.md`
- Version: canvas-web 0.25.0, a minor for the new page. The product 0.25.0.

## Product Layer
- User stories:
  - US-001: As an Owner or an Admin, I want a page that manages the team. Then I need no script or API call.
- Acceptance criteria confirmed: 4. See `requirements/req-001-team-page.md`.
- Constraints: the page offers only the changes the API allows the caller. The API still decides.
- Integrations: the team API

## Architecture Layer
- Latency target: the list shows within 1 s on a local server
- Availability target: unchanged
- Scalability target: up to 1,000 people in one list
- Security: the page holds no rule the server lacks. A hidden button is a convenience, and the API refuses the call anyway.
- Data privacy: the page shows names and emails only to Owners and Admins, as the API does
- Observability: the server logs each change, as before
- Cost boundary: none

## Engineering Layer
- Stack: React and TypeScript
- Build target: the browser
- Components:
  - canvas-web: the team API client, the team page, the `/team` route, and the **Team** link.
  - e2e: a Playwright test against Keycloak.
- Dependency order: the client, the page, the route and link, then the e2e test.
- Data ownership: unchanged. Keycloak holds people.
- Deployment: none
- API versioning: unchanged

## Scope
- In: list, add, edit, remove with an inheritor, restore, and resend the set-up email
- Out: the account page and mail set-up. 0000156 holds mail.
- Deferred: the account page waits for the UI redesign in 0000152

## Assumptions
- `emailVerified` false means the person has not finished set-up. Impact if wrong: the state column misleads, and the person can still sign in.

## Risks
- An Admin sees a button the API refuses: likelihood low, impact low. Mitigation: the page shows actions by the same rules as the API, and shows the refusal text if one slips through
- Removal by mistake: likelihood medium, impact medium. Mitigation: a dialog asks for the inheritor and states the effect. Restore undoes the account change

## Dependencies
- Upstream: ADR-0169, ADR-0170
- Downstream: 0000156
- Approved dependencies: none new

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - team-page | ravintio-implement | one component with tests |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 25 Dec 2026 @ 09:53 UTC

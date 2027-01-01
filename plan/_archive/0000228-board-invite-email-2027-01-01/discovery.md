---
title: "Discovery - 0000228-board-invite-email"
summary: "Raw discovery-pass findings for board invites that send email and create guest accounts."
---
# Discovery - 0000228-board-invite-email

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000228-board-invite-email, cut from origin/main at e53288f9` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.61.1`. `releaseSize: large`.
- Last archive: `plan/_archive/0000227-dns-cname-guide-2026-12-31`. Backlog: none open.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- The human invited two addresses as Editors from the Share panel. The panel showed "Invited · hasn't signed in yet", and no email arrived.
- `PUT /api/v1/canvases/{canvasId}/invites/{email}` in `src/sync-server/src/api.ts` stores a `canvas_invites` row and sends no mail (ADR-0014, ADR-0085). An invite turns into membership when a person with that verified email opens the board.
- Editors invite in a new-only mode (ADR-0170). Agent tokens hold no member row, so every sharing route refuses them with 403 `not-member`.
- The sync server has an SMTP mailer (`src/sync-server/src/mailer.ts`, ADR-0175). The team handler and the support script use it.
- The Team page creates a Keycloak account and asks Keycloak to send the set-password email (ADR-0169, ADR-0173). `sendSetupEmail` returns false when Keycloak can't send.
- Team roles: `owner` and `admin` are the realm roles `team-owner` and `team-admin`. Every other enabled person is a `member`. No guest role exists.
- A member already sees only their own boards and no Team link. Any signed-in person can create a board through `POST /api/v1/canvases`.
- The realm sets `registrationAllowed: false`. The server guide says nobody registers alone, and `deploy/server/add-user.sh` adds accounts by hand.
- `team-setup.sh` creates the realm roles on a live realm. Both realm files list the roles for a new realm.
- The Keycloak integration suite (`src/sync-server/test/team-keycloak.test.ts`) runs against Keycloak and Mailpit in CI (ADR-0172).
- The board address is `{appUrl}/c/{canvasId}`.
- The human's rules, 2027-01-01 00:58 UTC and 01:00 UTC: owners and admins choose guest or team member for a new person. An invite from a member creates a guest. A guest can become a team member later.
- Constraining ADRs: ADR-0014, ADR-0084, ADR-0085, ADR-0099, ADR-0169, ADR-0170, ADR-0173, ADR-0174, ADR-0175, ADR-0182, ADR-0194.

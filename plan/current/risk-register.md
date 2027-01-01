---
title: "Risk Register - A board invite sends an email"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - A board invite sends an email

**Feature:** 0000228-board-invite-email
**Version:** 0.62.0

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | An invite tells an editor whether an address has an account | medium | low | Only board editors invite, under the call limiter, and the log holds no address | open |
| R-002 | security | A guest or agent creates a team Member | low | high | The server checks the inviter's team role on each creation, and unit tests cover each inviter | open |
| R-003 | operational | A live realm without `board-guest` fails guest creation | high | medium | The answer reads `create-failed`, and the guide names `team-setup.sh` | open |
| R-004 | operational | Keycloak or SMTP is slow, and the invite waits | medium | low | The mailer has a timeout, and the row lands first | open |
| R-005 | technical | Keycloak refuses a user with no first or last name | low | medium | The Keycloak suite in CI creates one, and the email asks for the name | open |
| R-006 | security | An editor resends set-password mail to someone else's unverified account | low | low | The mail goes only to that account's own address | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The `canvas-web` client accepts `{appUrl}/c/{id}` as a redirect. Likelihood medium. | The set-password email ends on the home page. Both realms allow `{origin}/*` today | open |
| A-002 | The live server has SMTP for Keycloak and the sync server. Likelihood medium. | Every email reads `failed` or `off`, and the panel says so | open |

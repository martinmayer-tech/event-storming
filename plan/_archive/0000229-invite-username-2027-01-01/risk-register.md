---
title: "Risk Register - An invited person picks a username"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - An invited person picks a username

**Feature:** 0000229-invite-username
**Version:** 0.63.0

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | The username check helps someone list usernames | low | low | Only a person in set-up reaches it, at 30 calls a minute, and it answers yes or no | open |
| R-002 | security | A person takes a `service-account-` name and drops off the Team page | low | high | The realm username policy refuses the prefix | open |
| R-003 | operational | A live realm before `team-setup.sh` lacks `account-setup`, so new people skip the set-up page | high | low | The guide names the step, and the invite still works | open |
| R-004 | operational | A live username outside the policy meets Keycloak's profile page at sign-in | low | low | The old rules already match the policy above 2 characters | open |
| R-005 | technical | The cause of the empty field on the live realm stays unknown | medium | medium | The invite path no longer shows that page, and the browser test proves the set-up page shows the address | open |
| R-006 | security | A mistyped new address locks the person out | medium | low | The page names the address, and an Owner or Admin fixes it on the Team page | open |

## Assumptions

| ID | Assumption | Likelihood | Impact if wrong |
|----|-----------|------------|-----------------|
| A-001 | Keycloak marks the address verified when the person follows an invite link with `VERIFY_EMAIL` | medium | A second verification email. The browser test checks it |
| A-002 | A realm import accepts the user profile as a component | medium | The test realm keeps the stock profile. The Keycloak suite checks it |

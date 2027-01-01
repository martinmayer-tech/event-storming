# Changelog (0000228-board-invite-email, 01 Jan 2027)

**Feature:** A board invite sends an email
**Version:** 0.62.0
**PR:** [#281](https://github.com/martinmayer-tech/event-storming/pull/281). The north-star skill sets the link in its post-merge commit

## What changed

- Each board invite now sends an email. A person with an account gets a link to the board. A person who hasn't set a password gets the set-password email again.
- An invite to an address with no account creates one, and the set-password email ends on the board.
- A new person is a board guest unless a team Owner or Admin chooses **Team member**. A Member's invite and an agent token's invite always add a guest.
- A board guest opens only the boards shared with them. They can't create a board or see the Team page.
- An Owner or Admin makes a guest a team member with **Make team member** on the Team page. The person keeps their boards and gets a notice email.
- The Share panel says what each invite did. It names who can help when the inviter can't create an account, and **Resend** tries a pending invite again.
- Editor agent tokens can invite, through the same route. `POST /api/v1/canvases/{id}/invites/{email}/email` resends.
- The realm gains the `board-guest` role, and `team-setup.sh` adds it.
- ADR-0231 sets the guest rules, and ADR-0232 sets the delivery.

## Why

The human invited two addresses as Editors. The panel said "Invited", but no email went out and no account existed. The human asked that an invite invite people who aren't members. The human then set the guest rules on 2027-01-01.

## Deviations

- The guest check sits on the Yjs board claim, not on `POST /canvases`, because people create boards by opening a new board id.
- The Mailpit browser spec and the Keycloak suite run in CI only. The local stack has no Mailpit container.
- The rehearsals now add bob before the invite, because an invite now creates a missing account.

## Validation results

- The full suite passed in a clean clone. CI passed on the final head, with the Mailpit spec in each browser.
- A run against the server from source verified 15 criteria over HTTP.
- The security review found no critical or high finding.

## Skipped phases

None

---
title: "Story Map - 0000005-human-auth"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000005-human-auth

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Sign in | Reach the sign-in page from a canvas link | US-001 | REQ-001 |
| Sign in | Sign in through Keycloak and return to the canvas | US-001 | REQ-001 |
| Sign in | Stay signed in while the access token renews | US-001 | REQ-001 |
| Sign in | Sign out from the user menu | US-001 | REQ-001 |
| Open a canvas | Connect to the sync server with an access token | US-001 | REQ-002 |
| Open a canvas | Reconnect with a fresh token after the old one expires | US-001 | REQ-002 |
| Open a canvas | Claim an unclaimed canvas as its owner | US-002 | REQ-003 |
| Open a canvas | See an access message as a non-member | US-002 | REQ-003 |
| Open a canvas | Pick a canvas from a list of own canvases | none | gap: out of scope |
| Share a canvas | Invite a person by email as editor or viewer | US-003 | REQ-004 |
| Share a canvas | Join a canvas through an invite on first open | US-003 | REQ-004 |
| Share a canvas | Change a role or remove a member | US-003 | REQ-004 |
| Share a canvas | View a canvas read-only as a viewer | US-003 | REQ-005 |
| Share a canvas | Send the invite by email | none | gap: out of scope |
| Operate the server | Configure the issuer, audience, and key set | US-001 | REQ-002 |
| Operate the server | List the web origins the server accepts | US-004 | REQ-006 |
| Operate the server | Issue tokens for agents | none | gap: out of scope |

## Gaps

- Canvas list page: the north star asks for no list now. A canvas id stays a random UUID in the address bar.
- Email delivery of invites: the owner tells the invitee the canvas link. The invite waits until that person signs in with the verified email.
- Agent tokens: row 0000007 adds agent tokens and the agent API beside human tokens.

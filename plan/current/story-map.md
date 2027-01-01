---
title: "Story Map - 0000228-board-invite-email"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000228-board-invite-email

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Invite | Type an address and pick Editor or Viewer | US-002 | REQ-002 |
| Invite | Pick Board guest or Team member, as an Owner or Admin | US-002 | REQ-002 |
| Invite | Create the account of a new address | US-002 | REQ-002 |
| Invite | Email a person who has an account | US-003 | REQ-003 |
| Invite | Read whether the email went out | US-004 | REQ-004 |
| Invite | Send the email again | US-004 | REQ-004 |
| Invite | Invite through the API as an agent | US-005 | REQ-005 |
| Join | Set a password and land on the board | US-002 | REQ-002 |
| Join | Open only the shared boards, as a guest | US-001 | REQ-001 |
| Manage | See guest and member on the Team page and in the Share panel | US-001 | REQ-001 |
| Manage | Make a guest a team member | US-006 | REQ-006 |
| Run the server | Add the guest role to a live realm | US-007 | REQ-007 |
| Invite | Invite through an MCP tool | none | gap: out of scope |

## Gaps

- An MCP tool for invites. Agents invite through the REST API. The quality bar asks for API parity, which REQ-005 gives.

---
title: "Domain Glossary - A board invite sends an email"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.1.0"
---
# Domain Glossary - A board invite sends an email

**Feature:** 0000228-board-invite-email
**Version:** 0.62.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Board guest | A person with an account who opens only the boards shared with them, and who is not on the team | guest | ADR-0231, the Team page, the Share panel |
| Team member | A person on the team with no Owner or Admin role | Member | ADR-0169 |
| Delivery | What the server did about an invite after it stored the row: the account outcome and the mail outcome | invite delivery | ADR-0232 |
| Board-link email | The sync server's email that names the board and links to it | board link | ADR-0232 |
| Set-password email | Keycloak's execute-actions email, worded as an invitation | invitation email | ADR-0173 |
| Promotion | An Owner or Admin making a board guest a team member | promote | REQ-006 |

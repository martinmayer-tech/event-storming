---
title: "Domain Glossary - An invited person picks a username"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.1.0"
---
# Domain Glossary - An invited person picks a username

**Feature:** 0000229-invite-username
**Version:** 0.63.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Set-up page | The app page where an invited person finishes their account after the Keycloak password page | set-up form | REQ-001, ADR-0233 |
| `account-setup` | The realm role of an account whose set-up page is still open | set-up role | REQ-001, REQ-005 |
| Username policy | The rule for every username: 3 to 64 of `a-z`, `0-9`, `.`, `_`, `-`, starting with a letter or digit, never `service-account-` | username rule | REQ-002, REQ-004, ADR-0234 |
| Availability check | The route that answers whether a username is free for the person in set-up | username check | REQ-002 |
| Changed address | An address at set-up that differs from the invited one | new address | REQ-003, ADR-0235 |
| Invited address | The address that the invite email went to, which the link proves | | REQ-003 |

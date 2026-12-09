---
title: "Domain Glossary - Human sign-in and canvas access"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.5.0"
---
# Domain Glossary - Human sign-in and canvas access

**Feature:** 0000005-human-auth
**Version:** 0.5.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas | One infinite surface that holds one EventStorming map. A canvas id names it. | board, map | sync-server, canvas-web |
| Identity provider | The OpenID Connect server that signs users in. Keycloak in tests. | IdP | canvas-web, sync-server |
| Access token | A signed JWT from the identity provider that the sync server checks | bearer token | canvas-web, sync-server, e2e |
| Subject | The stable user id in the token `sub` claim | user id | sync-server |
| Member | A user with a role on a canvas | collaborator | sync-server, canvas-web |
| Role | One of owner, editor, or viewer | permission | sync-server, canvas-web |
| Owner | The member who claimed the canvas and may share it | creator | sync-server, canvas-web |
| Editor | A member who may read and change the canvas | writer | sync-server, canvas-web |
| Viewer | A member who may only read the canvas | reader | sync-server, canvas-web |
| Claim | The step that makes the first signed-in opener of a canvas its owner | create | sync-server |
| Invite | A pending role for an email address that turns into membership on first open | invitation | sync-server, canvas-web |
| Origin allowlist | The web origins the sync server accepts, from `ALLOWED_ORIGINS` | allowed origins | sync-server |
| Test realm | The Keycloak realm with test clients and test users, for local runs and CI only | realm | e2e, docker-compose |

---
title: "ADR 0175: Support requests and the server's own mail"
summary: "An Owner asks support to remove or demote another Owner, the sync server emails the request, and a server script decides it."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0175 - Support requests and the server's own mail

**Feature:** 0000160-support-requests
**Decided by:** the human, with the agent
**Date:** 2026-12-26T17:16:29Z

## Context

ADR-0174 stops an Owner from removing another Owner or changing their role. The human wanted those changes to go through support. The Owner gives reasons and waits for approval. The human also wanted an email to `event-storming@martinmayer.tech` for each request. Until now only Keycloak sent mail.

## Decision

- The sync server sends its own mail over SMTP. It reads the same `SMTP_*` settings as Keycloak, and runs without mail while `SMTP_HOST` is empty.
- The mailer has no dependency. It speaks SMTP with STARTTLS and AUTH PLAIN, and sends the body as base64.
- An Owner sends `POST /api/v1/team/people/{id}/support-request` with a kind, reasons, and a new role or an inheritor.
- The server keeps one pending request for each target in a `support_requests` table.
- The server emails each request to `SUPPORT_EMAIL`, which defaults to `event-storming@martinmayer.tech`.
- The list of people shows the pending request, so the row reads **Waiting for support**. The Owner who asked can withdraw it.
- `deploy/server/support.sh` lists, approves, or declines requests. Approval checks the request again, then uses the same removal steps as the team API.
- Both decisions email the Owner who asked.

## Alternatives Considered

- Ask Keycloak to send the mail. Keycloak sends only its own account emails.
- Add an SMTP library. The server needs one plain message at a time, and a small client keeps the dependency list short.
- Approve requests on a web page. Support is the human with server access, so a script needs no new sign-in role.

## Consequences

- The script runs in its own process. It can't close an approved person's open board connections. Those end when the access token expires.
- If the mail fails, the request still waits. The answer carries `mailSent: false`, and `support.sh list` shows it.

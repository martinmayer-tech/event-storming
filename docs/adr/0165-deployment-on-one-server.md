---
title: "ADR 0165: Deployment on one server"
summary: "Scripts and Compose files run the whole app on one Linux server, with Caddy, Keycloak, and daily backups."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0165 - Deployment on one server

**Feature:** 0000148-server-deployment
**Decided by:** agent
**Date:** 2026-12-20T10:24:29Z

## Context

The production files left the proxy, the sign-in service, and the backups to the person who deploys. The twelfth goal asks for one small server with Keycloak. The human rents it and owns the domain.

## Decision

- `deploy/server` adds Caddy, Keycloak with its own database, and a daily backup to the production files.
- Caddy gets and renews every certificate. A helper copies the one of the TURN host to coturn.
- The public reaches one Keycloak realm only. The scripts manage people inside the container, so no admin page is public.
- `setup.sh` makes every secret and never replaces an old settings file.
- The rehearsal of ADR-0164 runs these files, and no longer a proxy and a test realm of its own.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A hosted sign-in service | Nothing to run | Another account and another company that holds the email addresses | The human chose Keycloak |
| nginx with certbot | The page already uses nginx | Two tools and a timer for what Caddy does alone | Caddy has fewer parts to fail |
| Kubernetes or a managed container service | It grows further | It costs more and needs more care, and the server holds state in one process | One server fits the usability sessions |

## Consequences

**Positive:**
- One command starts the app on a new server.
- CI tests the same files that a server runs.

**Negative:**
- One server is one point of failure.
- The person who deploys must copy the backups to another machine.

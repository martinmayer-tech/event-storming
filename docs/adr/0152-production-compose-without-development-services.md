---
title: "ADR 0152: Production Compose without development services"
summary: "The production override removes Keycloak and requires the issuer, origins, database password, and sync URL."
status: "proposed"
component: "deploy"
version: "0.1.0"
---
# ADR-0152 - Production Compose without development services

**Feature:** 0000136-production-compose-split
**Decided by:** agent
**Date:** 2026-12-19T21:50:51Z

## Context

The production override covered voice only (ADR-0046). The same command started Keycloak in development mode with test users whose passwords the README lists, and the sync server trusted that realm.

## Decision

- The override removes the `keycloak` service with `!reset`, and the sync server then waits for the database only.
- The override requires `OIDC_ISSUER`, `ALLOWED_ORIGINS`, `POSTGRES_PASSWORD`, and `VITE_SYNC_URL`. None has a default.
- `OIDC_JWKS_URL`, `OIDC_AUDIENCE`, and `VITE_OIDC_CLIENT_ID` stay optional, because the server and the page derive them.
- The file keeps its path, so the documented command now gives the safe result.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A separate production file with every service | Reads on its own | Two copies of each service drift apart | The override already exists |
| A Compose profile for Keycloak | Small change | The local command and CI would need a flag | Default passwords would stay |
| A README warning only | No code | Nothing enforces it | It was there before and did not stop the fault |

## Consequences

**Positive:**
- Nobody can sign in to a production set-up with a published test password.

**Negative:**
- The override needs Compose 2.24 or later.
- An operator must bring an identity provider.

# Changelog (0000136-production-compose-split, 19 Dec 2026)

**Feature:** Production Compose without development services
**Version:** 0.24.88
**PR:** [#139](https://github.com/martinmayer-tech/event-storming/pull/139). The north-star skill sets the link in its post-merge commit.

## What changed

- The production command no longer starts Keycloak, its test users, or any default password (ADR-0152).
- It now requires `OIDC_ISSUER`, `ALLOWED_ORIGINS`, `VITE_SYNC_URL`, and `POSTGRES_PASSWORD`. Compose names a missing one and stops.
- The README explains a production deployment, with the identity provider, the reverse proxy, and an existing database.

## Why

The documented production command also started a test sign-in service with published passwords, and the server trusted it.

## Deviations

None.

## Validation results

- Clean-clone full suite: 1,298 passed, 0 new failures, 1 inherited.
- the production files started PostgreSQL and the sync server with no Keycloak. `/health` answered 200, and the development origin got 403.

## Skipped phases

None

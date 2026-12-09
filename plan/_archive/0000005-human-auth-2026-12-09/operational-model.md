# Operational Model - Human sign-in and canvas access

**Feature:** 0000005-human-auth
**Version:** 0.5.0

## Component Ownership

| Component | Owner (team/role) | On-call Rotation | Escalation Path |
|-----------|------------------|-----------------|-----------------|
| sync-server | the agent | none, local runs only | the human |
| canvas-web | the agent | none, local runs only | the human |
| postgres | the agent | none, local runs only | the human |
| keycloak | the agent | none, local runs only | the human |

## Runbook Triggers

| Trigger | Condition | Action | Automated? |
|---------|-----------|--------|-----------|
| Auth config missing | sync-server exits with `auth-config-missing` | Set `OIDC_ISSUER`, then restart sync-server | no |
| Token refusals | Many `rejected` events with reason `invalid-token` | Check Keycloak health and the issuer and audience settings | no |
| Origin refusals | `rejected` events with reason `origin` | Add the web origin to `ALLOWED_ORIGINS` if it is genuine | no |
| Token expiry | A connection's token expires | The server closes it and the client reconnects with a fresh token | yes |

## Alerting Thresholds

| Alert | Metric | Warning Threshold | Critical Threshold | Channel |
|-------|--------|-------------------|-------------------|---------|
| none | none | none | none | none until a shared deployment exists |

## Deployment Model

| Component | Strategy | Rollback Plan | Health Check |
|-----------|----------|--------------|-------------|
| keycloak | Docker Compose recreate, image `keycloak/keycloak:26.4`, `start-dev --import-realm`, port 127.0.0.1:8080 | Recreate the container. The realm file restores the test state. | `GET /health/ready` on the management port |
| sync-server | Docker Compose recreate, waits for postgres, applies migration 002 at start-up | Check out the prior commit and rebuild. Migration 002 adds tables only. | `GET /health` |
| canvas-web | Docker Compose recreate with the OIDC build variables | Check out the prior commit and rebuild | HTTP 200 on `/` |

The realm file holds test user passwords and Compose holds a Keycloak admin default. Both serve local runs only. Production supplies its own identity provider and secrets.

## Backup and Recovery

| Data Store | Backup Frequency | Retention | Recovery Time Objective | Recovery Point Objective |
|-----------|-----------------|-----------|------------------------|------------------------|
| PostgreSQL `pgdata` volume, now with membership tables | Out of scope. Operators run `pg_dump` | Set by the operator | Not defined | As in 0000004 |
| Keycloak test realm | The realm file in the repo | Git history | Container restart | The realm file |

# Operational Model - Offline editing, latency, and scale

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0

> The feature changes how sync-server refuses tokens and how canvas-web reconnects. Compose and CI services stay as they are.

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
| Expired token on connect | `rejected` events with reason `invalid-token` right after an outage | canvas-web renews the token and reconnects (ADR-0016) | yes |
| Renewal failure | The page asks for a reload after a failed silent renewal | Check Keycloak health. The local copy keeps the edits across the sign-in. | no |
| Many `invalid-token` refusals with no outage | A steady rate of `rejected` events with reason `invalid-token` | Check the server clock against Keycloak, then the issuer and audience settings | no |
| Lost link | The page shows `reconnecting` or `offline` | The provider retries with a 5 s cap and on the browser `online` event | yes |
| Stale local copy | A user reports a canvas that differs from the server | Sign out to clear every local copy, then sign in | no |
| Latency gate failure | The Performance job reports `scaleLatencyP95Ms` at 200 ms or more | Compare both modes with the spike values of 108 and 120 ms, then rerun once | no |
| Convergence failure | The Vitest job names a failing seed | Replay that seed locally and file a defect | no |

## Alerting Thresholds

| Alert | Metric | Warning Threshold | Critical Threshold | Channel |
|-------|--------|-------------------|-------------------|---------|
| none | none | none | none | none until a shared deployment exists |

## Deployment Model

| Component | Strategy | Rollback Plan | Health Check |
|-----------|----------|--------------|-------------|
| sync-server | Docker Compose recreate. No migration. | Check out the prior commit and rebuild. The prior build accepts tokens within 30 s of expiry again. | `GET /health` |
| canvas-web | Docker Compose recreate | Check out the prior commit and rebuild. Local copies stay in IndexedDB, and the prior build ignores them. | HTTP 200 on `/` |

## Backup and Recovery

| Data Store | Backup Frequency | Retention | Recovery Time Objective | Recovery Point Objective |
|-----------|-----------------|-----------|------------------------|------------------------|
| PostgreSQL `pgdata` volume | Out of scope. Operators run `pg_dump` | Set by the operator | Not defined | As in 0000004 |
| Local canvas copies in browser IndexedDB | None. The server holds the canonical copy. | Until sign-out or a `forbidden` refusal | A reconnect restores the server state | Edits made since the last sync live only in the local copy |

# Operational Model - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0

## Component Ownership

| Component | Owner (team/role) | On-call Rotation | Escalation Path |
|-----------|------------------|-----------------|-----------------|
| sync-server | the agent | none, local runs only | the human |
| canvas-web | the agent | none, local runs only | the human |
| postgres | the agent | none, local runs only | the human |

## Runbook Triggers

| Trigger | Condition | Action | Automated? |
|---------|-----------|--------|-----------|
| Database unreachable | sync-server exits non-zero with a JSON log line, or `DATABASE_URL` is unset and `SYNC_STORAGE` is not `memory` | Start postgres, check `pg_isready`, then restart sync-server | no |
| Storage error | A `storage-error` log event appears | Read the event, check the postgres logs, and restart sync-server if the error persists | no |
| Shutdown | SIGTERM or SIGINT reaches sync-server | `server.destroy()` flushes every loaded canvas to PostgreSQL | yes |

## Alerting Thresholds

| Alert | Metric | Warning Threshold | Critical Threshold | Channel |
|-------|--------|-------------------|-------------------|---------|
| none | none | none | none | none until a shared deployment exists |

## Deployment Model

| Component | Strategy | Rollback Plan | Health Check |
|-----------|----------|--------------|-------------|
| postgres | Docker Compose recreate, image `postgres:16-alpine`, named volume `pgdata`, no host port | Keep the `pgdata` volume and recreate the container | `pg_isready` |
| sync-server | Docker Compose recreate, waits for postgres healthy, applies SQL migrations at start-up | Check out the prior commit and rebuild | `GET /health` |
| canvas-web | Docker Compose recreate | Check out the prior commit and rebuild | HTTP 200 on `/` |

The Compose file publishes ports 127.0.0.1:1234 and 127.0.0.1:5173 only. The `DATABASE_URL` default in Compose holds a local-development password, not a secret. Production must supply its own value.

## Backup and Recovery

| Data Store | Backup Frequency | Retention | Recovery Time Objective | Recovery Point Objective |
|-----------|-----------------|-----------|------------------------|------------------------|
| PostgreSQL `pgdata` volume | Out of scope. Operators run `pg_dump` | Set by the operator | Not defined | About 2 s of server-side edits after a crash, 0 after a graceful restart |

After a crash, connected clients resend unsynced state on reconnect.

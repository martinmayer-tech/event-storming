# Operational Model - Walking skeleton

**Feature:** 0000001-walking-skeleton
**Version:** 0.1.0

## Component Ownership

| Component | Owner (team/role) | On-call Rotation | Escalation Path |
|-----------|------------------|-----------------|-----------------|
| sync-server | the agent | none, local runs only | the human |
| canvas-web | the agent | none, local runs only | the human |

## Runbook Triggers

| Trigger | Condition | Action | Automated? |
|---------|-----------|--------|-----------|
| Health check fails | `GET /health` does not return 200 | Restart the container with `docker compose restart sync-server` | yes, Compose restart policy |

## Alerting Thresholds

| Alert | Metric | Warning Threshold | Critical Threshold | Channel |
|-------|--------|-------------------|-------------------|---------|
| none | none | none | none | none until a shared deployment exists |

## Deployment Model

| Component | Strategy | Rollback Plan | Health Check |
|-----------|----------|--------------|-------------|
| sync-server | Docker Compose recreate | Check out the prior commit and rebuild | `GET /health` |
| canvas-web | Docker Compose recreate | Check out the prior commit and rebuild | HTTP 200 on `/` |

## Backup and Recovery

| Data Store | Backup Frequency | Retention | Recovery Time Objective | Recovery Point Objective |
|-----------|-----------------|-----------|------------------------|------------------------|
| Canvas documents in memory | none | none | not applicable | Row 4 adds PostgreSQL |

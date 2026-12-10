# Operational Model - Agent API

**Feature:** 0000007-agent-api
**Version:** 0.7.0

> The feature adds agent tokens, REST routes, an event stream, and an update check to sync-server. It adds no service and no Compose or CI change.

## Component Ownership

| Component | Owner (team/role) | On-call Rotation | Escalation Path |
|-----------|------------------|-----------------|-----------------|
| sync-server | the agent | none, local runs only | the human |
| canvas-web | the agent | none, local runs only | the human |
| board-model | the agent | none, local runs only | the human |
| postgres | the agent | none, local runs only | the human |
| keycloak | the agent | none, local runs only | the human |

## Runtime Changes

| Change | Component | Detail |
|--------|-----------|--------|
| Migration `003_agent_tokens.sql` | sync-server | Adds the `agent_tokens` table. The change is additive. It runs at start-up under the existing advisory lock. |
| Agent REST routes | sync-server | New sticky, canvas, and token routes join `/api/v1` on the existing port |
| Event stream | sync-server | `GET /api/v1/canvases/{id}/events` upgrades to a JSON WebSocket on the same port |
| Update check | sync-server | Each loaded canvas keeps a shadow document. Memory per loaded canvas roughly doubles. |
| Log lines | sync-server | The server logs token issue and revocation by token id. It logs each refused update by reason. No line holds a secret or a URL query. |

## Runbook Triggers

| Trigger | Condition | Action | Automated? |
|---------|-----------|--------|-----------|
| Leaked agent token | An owner reports a token in a log, a screenshot, or an agent config | The owner revokes the token in the **Share** panel or through the API. The server closes its connections within 1 s. The owner issues a new token. | no |
| Client stuck on `invalid-update` | A page shows the reload prompt after a document close with reason `invalid-update` | The user reloads to load the server copy. If it recurs, read the refusal reason in the log and file a defect. | no |
| Log volume from refusals | Many refused-update lines from one connection. Hocuspocus writes a `console.error` for each refusal. | Find the token id or subject in the log. Revoke the token or remove the member. | no |
| Migration failure at start-up | sync-server exits before `GET /health` answers | Read the migration error. The advisory lock lets one instance run it. Restart once. | no |
| Event stream closed with 4401 | An agent reports a closed stream | Check whether the owner revoked the token or it expired. The owner issues a new token. | no |
| Latency gate failure | A REST, event stream, or update check test reports a p95 over its target | Compare with the spike values of 1.02 ms and 0.102 ms, then rerun once | no |

## Alerting Thresholds

| Alert | Metric | Warning Threshold | Critical Threshold | Channel |
|-------|--------|-------------------|-------------------|---------|
| none | none | none | none | none until a shared deployment exists |

## Deployment Model

| Component | Strategy | Rollback Plan | Health Check |
|-----------|----------|--------------|-------------|
| sync-server | Docker Compose recreate. Migration 003 runs at start-up. | Check out the prior commit and rebuild. The prior build ignores the `agent_tokens` table. Agent tokens stop working until the next upgrade. | `GET /health` |
| canvas-web | Docker Compose recreate | Check out the prior commit and rebuild. The **Share** panel loses the token section. | HTTP 200 on `/` |

## Backup and Recovery

| Data Store | Backup Frequency | Retention | Recovery Time Objective | Recovery Point Objective |
|-----------|-----------------|-----------|------------------------|------------------------|
| PostgreSQL `pgdata` volume, including `agent_tokens` | Out of scope. Operators run `pg_dump` | Set by the operator | Not defined | As in 0000004 |
| Shadow documents in sync-server memory | None. The server rebuilds each shadow from the live document. | Until the last client leaves the canvas | Rebuilt on load or after a refusal, in about 25 ms | Not applicable |

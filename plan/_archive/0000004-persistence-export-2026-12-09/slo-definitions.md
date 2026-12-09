# SLO Definitions - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0

> The team defers availability. No production deployment exists yet. No production telemetry exists either, so an integration test measures each SLO.

## Service Level Objectives

| SLO ID | Service / Component | SLI (what is measured) | Target | Window | Error Budget |
|--------|-------------------|----------------------|--------|--------|-------------|
| SLO-001 | sync-server | Proportion of changes that reach PostgreSQL within 2 s | 99% | Each integration test run | 1% of changes |
| SLO-002 | sync-server | Stickies lost across a graceful restart | 0 | Each integration test run | none |
| SLO-003 | sync-server | Sync latency against its baseline | Within 110% of baseline | Each CI run | 10% over baseline |

## SLI Definitions

| SLI ID | Name | Measurement Method | Data Source | Good Event Definition | Valid Event Definition |
|--------|------|-------------------|-------------|----------------------|----------------------|
| SLI-001 | Store delay | A timed read of PostgreSQL after each change | Integration test | The row shows the change within 2 s | Every change the test makes |
| SLI-002 | Durability | Compare stickies before and after a graceful restart | Integration test | The sticky exists after the restart | Every sticky created before the restart |
| SLI-003 | Sync latency | The existing sync latency gate | CI | Latency stays at or below 110% of baseline | Every gate run |

## Error Budget Policy

| Condition | Action |
|-----------|--------|
| Budget remaining > 50% | Normal development velocity |
| Budget remaining 25-50% | Prioritize reliability work |
| Budget remaining < 25% | Freeze non-critical changes, focus on reliability |
| Budget exhausted | All engineering effort goes to reliability until budget recovers |

## Burn Rate Alerts

| Alert | Burn Rate | Window | Severity |
|-------|-----------|--------|----------|
| Fast burn | not applicable, no production telemetry | not applicable | not applicable |
| Slow burn | not applicable, no production telemetry | not applicable | not applicable |

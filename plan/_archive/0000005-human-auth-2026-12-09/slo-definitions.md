# SLO Definitions - Human sign-in and canvas access

**Feature:** 0000005-human-auth
**Version:** 0.5.0

> The team defers availability. No production deployment exists yet, so an integration test or CI measures each SLO.

## Service Level Objectives

| SLO ID | Service / Component | SLI (what is measured) | Target | Window | Error Budget |
|--------|-------------------|----------------------|--------|--------|-------------|
| SLO-001 | sync-server | Reads or writes without a valid token and membership | 0 | Each integration test run | none |
| SLO-002 | sync-server | Time from member removal to a closed connection | 1 s or less | Each integration test run | none |
| SLO-003 | sync-server | Sync latency against its baseline | Within 110% of baseline | Each CI run | 10% over baseline |

## SLI Definitions

| SLI ID | Name | Measurement Method | Data Source | Good Event Definition | Valid Event Definition |
|--------|------|-------------------|-------------|----------------------|----------------------|
| SLI-001 | Unauthorised access | Connect with each bad token and as a non-member | Integration test | The server refuses the connection | Every attempt in the test |
| SLI-002 | Revocation delay | Time the close event after the removal call | Integration test | The connection closes within 1 s | Every removal in the test |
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

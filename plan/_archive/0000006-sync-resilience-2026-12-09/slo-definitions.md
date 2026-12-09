# SLO Definitions - Offline editing, latency, and scale

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0

> No production deployment exists yet, so CI or an integration test measures each SLO.

## Service Level Objectives

| SLO ID | Service / Component | SLI (what is measured) | Target | Window | Error Budget |
|--------|-------------------|----------------------|--------|--------|-------------|
| SLO-001 | sync-server, canvas-web | p95 sync latency for 20 clients with 50 ms on each hop, senders taking turns | Below 200 ms | Each CI run | none |
| SLO-002 | sync-server, canvas-web | p95 sync latency for 20 clients with 50 ms on each hop, all adding at once | Below 200 ms | Each CI run | none |
| SLO-003 | sync-server, canvas-web | Time from the link returning to offline edits reaching other clients | 10 s or less | Each integration and browser test run | none |
| SLO-004 | board-model | Lost or duplicated stickies across the fixed convergence seeds | 0 | Each CI run | none |
| SLO-005 | canvas-web | Unsynced edits lost across a reload | 0 | Each browser test run | none |
| SLO-006 | sync-server | Connections opened on an expired token | 0 | Each integration test run | none |
| SLO-007 | sync-server | Sync latency against its baseline | Within 110% of baseline | Each CI run | 10% over baseline |

## SLI Definitions

| SLI ID | Name | Measurement Method | Data Source | Good Event Definition | Valid Event Definition |
|--------|------|-------------------|-------------|----------------------|----------------------|
| SLI-001 | Scale latency, turns | Time from `addSticky` until all 19 other clients list the sticky | `scaleLatency.ts` in the Performance job | p95 of 400 samples stays below 200 ms | Every sample in the run |
| SLI-002 | Scale latency, burst | The same, with all 20 clients adding at once | `scaleLatency.ts` in the Performance job | p95 of 400 samples stays below 200 ms | Every sample in the run |
| SLI-003 | Reconnect delay | Time from restoring the link until each client lists every offline edit | `offline.test.ts` and `offline.spec.ts` | All copies match within 10 s | Every cut in the tests |
| SLI-004 | Convergence | Compare `listStickies` across 5 documents against the oracle of ids added minus ids deleted | `convergence.test.ts` in the Vitest job | All copies equal the oracle | Every seed in the fixed list |
| SLI-005 | Offline durability | Reload with unsynced edits, then compare the canvas | `offline.spec.ts` | Every unsynced edit shows after the reload | Every reload in the test |
| SLI-006 | Expired token refusal | Connect with a token past its `exp` | `auth.test.ts` and `sync-server.test.ts` | The server refuses with `invalid-token` and opens no connection | Every expired token in the tests |
| SLI-007 | Sync latency | The existing baseline gate (ADR-0009, ADR-0010) | CI | Latency stays at or below 110% of baseline | Every gate run |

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

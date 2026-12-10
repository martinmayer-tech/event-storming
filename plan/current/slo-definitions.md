# SLO Definitions - Agent API

**Feature:** 0000007-agent-api
**Version:** 0.7.0

> No production deployment exists yet, so CI or an integration test measures each SLO.

## Service Level Objectives

| SLO ID | Service / Component | SLI (what is measured) | Target | Window | Error Budget |
|--------|-------------------|----------------------|--------|--------|-------------|
| SLO-001 | sync-server | p95 time from a REST sticky write to a connected Yjs client, on a local run | Below 200 ms | Each integration test run | none |
| SLO-002 | sync-server | p95 time from a sticky write to the change message on each open event stream | Below 200 ms | Each integration test run | none |
| SLO-003 | sync-server | Time from revocation until every open connection of the token closes | 1 s or less | Each integration test run | none |
| SLO-004 | sync-server, board-model | p95 cost of the update check per update on a canvas of 2,000 stickies | Below 5 ms | Each CI run | none |
| SLO-005 | sync-server, board-model | Stored stickies that break the ADR-0003 schema after forged writes | 0 | Each integration test run | none |
| SLO-006 | sync-server, canvas-web | Existing sync latency gates for 20 clients, in turns and in a burst | Below 200 ms, as in 0000006 | Each CI run | none |
| SLO-007 | sync-server | Sync latency against its baseline | Within 110% of baseline | Each CI run | 10% over baseline |

## SLI Definitions

| SLI ID | Name | Measurement Method | Data Source | Good Event Definition | Valid Event Definition |
|--------|------|-------------------|-------------|----------------------|----------------------|
| SLI-001 | REST write latency | Time from each REST write until a connected Yjs client sees it | REQ-002 Vitest integration test in sync-server | p95 of 100 writes stays below 200 ms | Every write in the run |
| SLI-002 | Event stream latency | Time from each write until the stream receives the change message | REQ-003 Vitest integration test with `ws` clients | p95 of 100 writes stays below 200 ms | Every write in the run |
| SLI-003 | Revocation close | Time from the revoke call until the Yjs connection and the event stream close | REQ-001 and REQ-003 Vitest integration tests, Playwright revoke test | Both connections close within 1 s. The stream closes with code 4401. | Every revocation in the tests |
| SLI-004 | Update check cost | Time per update through the shadow document check | REQ-004 Vitest benchmark | p95 stays below 5 ms at 2,000 stickies | Every update in the benchmark |
| SLI-005 | Schema refusal | Send forged updates through a Node provider and bad REST bodies, then read the document | REQ-004 Vitest integration tests | The server refuses each one and stores none | Every forged case in the tests |
| SLI-006 | Scale latency | Time from `addSticky` until all 19 other clients list the sticky | `scaleLatency.ts` in the Performance job | p95 of 400 samples stays below 200 ms in each mode | Every sample in the run |
| SLI-007 | Sync latency | The existing baseline gate (ADR-0009, ADR-0010) | CI | Latency stays at or below 110% of baseline | Every gate run |

## Error Budget Policy

| Condition | Action |
|-----------|--------|
| Budget remaining > 50% | Normal development velocity |
| Budget remaining 25-50% | Prioritise reliability work |
| Budget remaining < 25% | Freeze non-critical changes, focus on reliability |
| Budget exhausted | All engineering effort goes to reliability until budget recovers |

## Burn Rate Alerts

| Alert | Burn Rate | Window | Severity |
|-------|-----------|--------|----------|
| Fast burn | not applicable, no production telemetry | not applicable | not applicable |
| Slow burn | not applicable, no production telemetry | not applicable | not applicable |

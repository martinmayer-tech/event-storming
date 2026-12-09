---
title: "ADR 0018: Latency and convergence proofs"
summary: "A Node delay proxy adds 50 ms on each hop for 20 Hocuspocus clients, and CI fails when p95 reaches 200 ms. A seeded test with drops, duplicates, and random order proves that five documents converge."
status: "proposed"
component: "e2e"
version: "0.6.0"
---
# ADR-0018 - Latency and convergence proofs

**Feature:** 0000006-sync-resilience
**Component:** e2e, board-model
**Decided by:** agent
**Date:** 2026-12-09T22:02:00Z

## Context

The north star sets a p95 below 200 ms for 20 clients with 50 ms of delay on each hop. It also asks for a proof that every copy converges. No test covers either today.

`src/e2e/perf/syncLatency.ts` times one sender and one receiver in Node with no injected delay (ADR-0010). The Performance gate compares its metrics with a stored baseline and fails on a rise above 10% (ADR-0009). ADR-0010 chose Node clients so that this row could inject delay into them.

`board-model.test.ts` checks two documents with updates in reverse order. No test drops or duplicates updates.

The P0 spike measured both:

| Measure | Result |
|---------|--------|
| p95, 20 clients, 50 ms per hop, senders take turns | 107.6 ms over 400 samples |
| p95, the same, all 20 add at once | 120.0 ms |
| p95 with no delay | 5.2 ms |
| Floor from two 50 ms hops | 100 ms |
| Seeded convergence test, 5 documents, 1,000 operations, 10% drops, 10% duplicates | 100 seeds passed, about 0.6 s per run |

The spike compared `listStickies` output, not raw map JSON, to judge convergence.

## Decision

**Delay proxy.**
- `src/e2e/perf/delayProxy.ts` runs a TCP proxy with `node:net` in the test process. It sits between the clients and the sync server.
- It holds each chunk for 50 ms in each direction and keeps the order of chunks on each socket.
- A hop is one direction of one client socket. A change from one client to another crosses two hops, so the floor is 100 ms.

**Latency test.**
- `src/e2e/perf/scaleLatency.ts` opens 20 Hocuspocus providers on one canvas, all through the proxy. Each signs in through the `e2e-cli` client (ADR-0013).
- Turn mode: each client adds a sticky in turn, 20 rounds, for 400 samples.
- Burst mode: all 20 clients add a sticky at once, 20 rounds, for 400 samples.
- A sample runs from the `addSticky` call until the sticky's entry appears in the stickies map of all 19 other clients. All clients share the Node clock (ADR-0010).
- After each round, the test checks every client's `listStickies` output outside the timed part. A `listStickies` call per update cost 485 ms at p95 in burst mode, which measured the test, not the sync.
- The test reports `scaleLatencyP95Ms` for each mode.
- `ci.perf.ts` runs it in the existing Performance job. The job fails when either p95 reaches 200 ms.
- The absolute gate does not replace the 10% baseline gate. That gate keeps its current metrics.

**Convergence test.**
- `src/board-model/test/convergence.test.ts` holds a seeded pseudo-random generator in the test file. It adds no dependency.
- Each seed builds 5 documents and applies 1,000 random operations: add, edit, move, and delete.
- The test delivers each document update to the other documents in random order. It drops 10% and delivers 10% twice.
- A final state-vector exchange between every pair repairs the drops, as a reconnect does.
- The test compares `listStickies` output, sorted by id, across all 5 documents. It never compares raw map JSON.
- The oracle: the final ids equal the ids added minus the ids deleted on any document.
- A fixed list of 100 seeds runs in the existing Vitest job. A failure names its seed in the test title and message.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Node delay proxy with 20 providers (chosen) | Extends the ADR-0010 path, needs no root rights, and runs on any runner | Covers the sync path, not the browser render path | `frameTimeMs` already gates rendering |
| Linux `tc netem` on the loopback device | Delays at the kernel level | Needs root on the runner and does not run on macOS | Fragile in CI and locally |
| 20 browser pages in Playwright | Covers the render path | 20 SwiftShader pages on a 2-vCPU runner measure CPU load, as ADR-0010 found | The metric would follow the runner, not the sync path |
| Add `scaleLatencyP95Ms` to the 10% baseline gate only | One gate | 10% of 108 ms sits inside the run-to-run spread above the 100 ms floor, and it never checks 200 ms | Flaky, and it misses the north-star target |
| Absolute 200 ms gate (chosen) | Checks the north-star target directly | A slow runner could near the limit | The spike left about 80 ms of headroom |
| Property-test library such as `fast-check` | Shrinks failing cases | A new dependency outside the approved list | A seeded generator and a printed seed suffice to replay a failure |
| Random seeds on each CI run | Wider coverage over time | A failure may not repeat on the next run | A fixed list keeps CI deterministic |
| A fixed list of 100 seeds (chosen) | Deterministic and replayable | Covers only those seeds | A maintainer can run more seeds locally |

## Affected Components

| Component | Impact |
|-----------|--------|
| e2e | Adds `delayProxy.ts`, `scaleLatency.ts`, and their tests. `ci.perf.ts` reports and gates `scaleLatencyP95Ms`. |
| board-model | Adds `convergence.test.ts`. No source change. |
| CI | The Performance job runs the latency test. The Vitest job runs the convergence seeds. No new job or service. |

## Consequences

**Positive:**
- CI proves the north-star latency target on every pull request.
- CI proves convergence under reordering, drops, duplicates, and reconnect.
- A failing seed replays locally from its printed value.

**Negative:**
- The Performance job runs 800 more samples. Turn mode alone takes about 45 s, since each of its 400 samples waits at least 100 ms.
- The latency test does not cover the browser render path.
- The convergence test runs in memory. It does not cover the server or the network.

**Risks:**
- A slow or shared runner pushes p95 near 200 ms. The job prints both p95 values, and a failure shows the margin.
- The proxy's own timers add delay under load. The spike measured the whole path, proxy included, at 120 ms in burst mode.

## Related ADRs

- ADR-0003 - depends-on
- ADR-0009 - extends
- ADR-0010 - extends
- ADR-0013 - depends-on

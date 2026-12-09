---
title: "Requirement: REQ-003 - Latency at scale"
summary: "A CI test proves p95 sync latency below 200 ms for 20 Node clients with 50 ms of delay on each hop."
status: "active"
version: "0.6.0"
---
# Requirement: REQ-003 - Latency at scale

**Feature:** 0000006-sync-resilience
**Source:** US-003
**Priority:** must-have

## User Story

As a facilitator among 20, I see each change within 200 ms at p95, so that the room works as one.

## Functional Requirements
- Component: e2e, with the Performance job in `.github/workflows/ci.yml`.
- `src/e2e/perf/delayProxy.ts` is a Node TCP proxy between each client and the sync server. It delays each chunk by 50 ms in each direction.
- A hop is one leg from client to server or from server to client. A change crosses two hops, so the floor is 100 ms.
- `src/e2e/perf/scaleLatency.ts` connects 20 Node clients with `@hocuspocus/provider` 4.10, each through its own proxy link.
- One sample is the time from a sender's `addSticky` until the sticky's entry appears in the stickies map of all 19 other clients. `listStickies` reads that map. After each round, the test checks every client's `listStickies` output outside the timed part.
- Turn mode: senders take turns, one sticky at a time. Burst mode: all 20 clients add at once.
- Each mode takes at least 200 samples and reports p50, p95, and the sample count.
- The Performance job runs the test against the CI sync server with tokens from the test realm. It fails when p95 reaches 200 ms in either mode.
- The existing gate still fails a regression above 10% from the stored baseline (ADR-0010).
- Test: Vitest unit tests cover the proxy delay and the percentile maths. The Performance job runs the full test.

## Acceptance Criteria
- [ ] AC-1: p95 below 200 ms with senders taking turns
  - Given 20 Node clients on one canvas, each through a 50 ms per-hop delay proxy
  - When senders take turns adding stickies for at least 200 samples
  - Then p95 of the time until all 19 others see each sticky is below 200 ms
- [ ] AC-2: p95 below 200 ms in burst mode
  - Given the same 20 clients and delay proxy
  - When all 20 clients add a sticky at once, for at least 200 samples
  - Then p95 is below 200 ms
- [ ] AC-3: CI fails the build at 200 ms
  - Given the Performance job in CI
  - When the scale latency test reports p95 of 200 ms or more in either mode
  - Then the job exits non-zero and the build fails
  - And the report names the mode, p95, and the sample count

## Dependencies
- 0000014-ci-sync-metric: the Node sync latency metric (ADR-0010)
- 0000003-infinite-canvas: the Performance job and its report
- 0000005-human-auth: test tokens through the `e2e-cli` client

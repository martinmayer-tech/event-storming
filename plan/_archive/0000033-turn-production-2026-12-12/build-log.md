---
title: "Build Log - 0000033-turn-production"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000033-turn-production

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000033-turn-production` |
| Pipeline start | `2026-12-12T02:05:04Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-12T02:05:04Z` |
| End | `2026-12-12T02:06:24Z` |
| Wall clock | `1` |
| Wall clock (s) | `80` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started in a clean clone with install and a local PostgreSQL 16, output in the scratchpad as baseline-0000033.txt (2026-12-12T02:05:56Z)
- Backlog: 0000034 left. It serves CI stability, not this row (2026-12-12T02:05:56Z)
- Adoption mode: standard-iterative, signal `plan/_archive/` holds 0000001 to 0000032 (2026-12-12T02:05:56Z)
- P0 exchange (what): Q: what does a production coturn need? / A: its own secret, a TLS certificate, a public address, a realm, and a blocklist of private peer ranges. [source: README limits, ADR-0036] (2026-12-12T02:05:56Z)
- P0 exchange (shape): Q: how does a deployment supply them? / A: a Compose override file, `deploy/coturn/compose.production.yml`, read with `-f` after the base file. Each setting comes from the environment. [source: agent] (2026-12-12T02:05:56Z)
- P0 exchange (missing): Q: what happens when a setting is missing? / A: Compose refuses to start, through `${VAR:?}`. No default secret reaches production. [source: agent] (2026-12-12T02:05:56Z)
- P0 exchange (ports): Q: which ports? / A: 3478 UDP and TCP, 5349 TCP for TLS, and the relay range, bound on all addresses. The override replaces the loopback bindings. [source: agent] (2026-12-12T02:05:56Z)
- P0 exchange (sync server): Q: does the sync server change? / A: no code. The override makes `TURN_URLS` and `TURN_SECRET` required for it too. [source: ADR-0036] (2026-12-12T02:05:56Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. Compose override S 1, e2e test S 1, docs S 1. 3 of 14 points. [source: agent] (2026-12-12T02:05:56Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.24.0. A new deployment option, and no change to local use. [source: p0-start-version-bump] (2026-12-12T02:05:56Z)
- Scope Lock (happy path): an operator sets the TURN settings and starts Compose with the override. The relay then serves TLS on 5349. The sync server hands out `turns:` URLs. [source: agent]
- Scope Lock (first-run path): a developer runs Compose without the override, and local voice works as today. [source: agent]
- Scope Lock (error path): a missing setting stops Compose before any container starts, with a message that names the setting. [source: agent]
- Scope Lock (cross-session continuity): coturn keeps no state. A restart reads the same settings and certificate. [source: agent]
Scope Lock complete. All four scenario paths captured.
- Design confirmed: agent (2026-12-12T02:06:23Z)
- Run speed: standard (2026-12-12T02:06:23Z)
- Complete: P0 (2026-12-12T02:06:24Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-12T02:06:24Z` |
| End | `2026-12-12T02:07:20Z` |
| Wall clock | `0` |
| Wall clock (s) | `56` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Consistency check: clean (2026-12-12T02:07:20Z)
- Complete: P1 (2026-12-12T02:07:20Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-12T02:07:20Z` |
| End | `2026-12-12T02:12:25Z` |
| Wall clock | `5` |
| Wall clock (s) | `305` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-12T02:07:33Z)
- GREEN: U1 (2026-12-12T02:07:52Z)
- Done: U1 (code, inline, none, 2026-12-12T02:07:52Z)
- Tests run: REQ-001, REQ-002: src/e2e/deploy/turn-production.test.ts, plus docker compose config with and without TURN_SECRET (2026-12-12T02:07:52Z)
- RED: U2 (2026-12-12T02:07:55Z)
- GREEN: U2 (2026-12-12T02:08:30Z)
- Done: U2 (content, inline, none, 2026-12-12T02:08:30Z)
- Baseline: 1007 passed, 1 skipped, 0 failed in the clean clone (2026-12-12T02:08:46Z)
- Tests run: full suite: 1011 passed, 0 failed, 1 skipped in the clean clone (2026-12-12T02:12:25Z)
- Complete: P2 (2026-12-12T02:12:25Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-12T02:12:25Z` |
| End | `2026-12-12T02:14:35Z` |
| Wall clock | `2` |
| Wall clock (s) | `130` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: subagent, 2 cycles, 6 edits, prose-check exit 0 (2026-12-12T02:14:27Z)
- Complete: P3 (2026-12-12T02:14:35Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-12T02:14:35Z` |
| End | `2026-12-12T02:38:03Z` |
| Wall clock | `23` |
| Wall clock (s) | `1408` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 (2026-12-12T02:14:42Z)
- Complete: P4 (2026-12-12T02:14:42Z)

- P4 closed: 2026-12-12T02:38:03Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `32` |
| Total wall clock (s) | `1979` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 18s (run 48917996172, 2026-12-12T02:38:11Z)
- Merged: PR #34 (2026-12-12T02:38:03Z)

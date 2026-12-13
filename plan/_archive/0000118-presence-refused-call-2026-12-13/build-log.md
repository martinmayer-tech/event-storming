---
title: "Build Log - 0000118-presence-refused-call"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000118-presence-refused-call

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000118-presence-refused-call` |
| Pipeline start | `2026-12-13T23:18:02Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-13T23:18:02Z` |
| End | `2026-12-13T23:18:27Z` |
| Wall clock | `0` |
| Wall clock (s) | `25` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Backlog: empty, nothing to pull in (2026-12-13T23:18:26Z)
- Adoption mode: standard-iterative, signal plan/_archive/ holds 0000001 to 0000117 (2026-12-13T23:18:26Z)
- P0 exchange (expected behaviour): Q: what should hold? / A: a call refused with 403 marks no presence. [source: agent, roadmap row 0000118] (2026-12-13T23:18:26Z)
- P0 exchange (acceptance check): Q: how does the run prove it? / A: an API test, then a probe. [source: agent] (2026-12-13T23:18:26Z)
- P0 exchange (version): Q: version bump? / A: patch on sync-server. The product follows to 0.24.73. [source: p0-start-version-bump] (2026-12-13T23:18:26Z)
- Skipped: Scope Lock self-check and Discovery Gate Checklist (light track) (2026-12-13T23:18:26Z)
- Design confirmed: agent (2026-12-13T23:18:26Z)
- Run speed: standard (2026-12-13T23:18:27Z)
- Complete: P0 (2026-12-13T23:18:27Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-13T23:18:27Z` |
| End | `2026-12-13T23:19:08Z` |
| Wall clock | `0` |
| Wall clock (s) | `41` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Consistency check: clean (2026-12-13T23:19:08Z)
- Complete: P1 (2026-12-13T23:19:08Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-13T23:19:08Z` |
| End | `2026-12-13T23:26:19Z` |
| Wall clock | `7` |
| Wall clock (s) | `431` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-13T23:19:21Z)
- GREEN: U1 (2026-12-13T23:19:53Z)
- Done: U1 (code, inline, none, 2026-12-13T23:19:53Z)
- Tests run: REQ-001: test/presence-history-api.test.ts, test/canvas-api.test.ts, test/ice-servers.test.ts, test/tutorial-progress-api.test.ts, test/voice-signalling.test.ts (2026-12-13T23:19:53Z)
- RED: U2 (2026-12-13T23:19:53Z)
- GREEN: U2 (2026-12-13T23:20:29Z)
- Done: U2 (content, inline, none, 2026-12-13T23:20:29Z)
- Tests run: REQ-001: repo/, test/docs.test.ts, test/config-manifest.test.ts (2026-12-13T23:20:29Z)
- Environment: the baseline overlapped an agent database test run on the same test database. test/update-check.test.ts passed twice alone. (2026-12-13T23:22:22Z)
- Tests run: full suite: 1237 passed, 0 failed (2026-12-13T23:26:19Z)
- Complete: P2 (2026-12-13T23:26:19Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-13T23:26:19Z` |
| End | `2026-12-13T23:28:06Z` |
| Wall clock | `1` |
| Wall clock (s) | `107` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Security review: plan/current/security-report.md, no critical or high finding (2026-12-13T23:26:40Z)
- Docs edit pass: 2 edits in 1 cycle(s), prose-check exit 0 (2026-12-13T23:28:06Z)
- Tests run: Playwright: 40 passed (2026-12-13T23:28:06Z)
- Complete: P3 (2026-12-13T23:28:06Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-13T23:28:07Z` |
| End | `2026-12-13T23:34:00Z` |
| Wall clock | `5` |
| Wall clock (s) | `353` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1 (2026-12-13T23:28:19Z)
- Complete: P4 (2026-12-13T23:28:19Z)

- P4 closed: 2026-12-13T23:34:00Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `15` |
| Total wall clock (s) | `958` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 21s (run 49178924703, 2026-12-13T23:34:18Z)
- Merged: PR #120 (2026-12-13T23:34:00Z)

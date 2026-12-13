---
title: "Build Log - 0000108-email-subject-code-points"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000108-email-subject-code-points

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000108-email-subject-code-points` |
| Pipeline start | `2026-12-13T03:40:10Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-13T03:40:10Z` |
| End | `2026-12-13T03:40:49Z` |
| Wall clock | `0` |
| Wall clock (s) | `39` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Backlog: empty, nothing to pull in (2026-12-13T03:40:48Z)
- Adoption mode: standard-iterative, signal plan/_archive/ holds 0000001 to 0000107 (2026-12-13T03:40:48Z)
- P0 exchange (expected behaviour): Q: what should hold? / A: email and subject limits count code points, as the spec and database do. [source: agent, roadmap row 0000108] (2026-12-13T03:40:48Z)
- P0 exchange (acceptance check): Q: how does the run prove it? / A: route, token, and browser tests, then the probe. [source: agent] (2026-12-13T03:40:49Z)
- P0 exchange (version): Q: version bump? / A: patch on sync-server and canvas-web. The product follows to 0.24.63. [source: p0-start-version-bump] (2026-12-13T03:40:49Z)
- Skipped: Scope Lock self-check and Discovery Gate Checklist (light track) (2026-12-13T03:40:49Z)
- Design confirmed: agent (2026-12-13T03:40:49Z)
- Run speed: standard (2026-12-13T03:40:49Z)
- Complete: P0 (2026-12-13T03:40:49Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-13T03:40:49Z` |
| End | `2026-12-13T03:41:39Z` |
| Wall clock | `0` |
| Wall clock (s) | `50` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Consistency check: clean (2026-12-13T03:41:39Z)
- Complete: P1 (2026-12-13T03:41:39Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-13T03:41:39Z` |
| End | `2026-12-13T03:47:15Z` |
| Wall clock | `5` |
| Wall clock (s) | `336` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-13T03:42:13Z)
- GREEN: U1 (2026-12-13T03:42:50Z)
- Done: U1 (code, inline, none, 2026-12-13T03:42:50Z)
- Tests run: REQ-001: src/sync-server/test/api.test.ts, src/sync-server/test/auth.test.ts, src/canvas-web/test/local-store.test.ts (2026-12-13T03:42:50Z)
- RED: U2 (2026-12-13T03:42:50Z)
- GREEN: U2 (2026-12-13T03:43:54Z)
- Done: U2 (content, inline, none, 2026-12-13T03:43:54Z)
- Tests run: full suite: 1217 passed, 0 failed (2026-12-13T03:47:15Z)
- Complete: P2 (2026-12-13T03:47:15Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-13T03:47:15Z` |
| End | `2026-12-13T03:49:57Z` |
| Wall clock | `2` |
| Wall clock (s) | `162` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: 1 edit in 1 cycle(s), prose-check exit 0 (2026-12-13T03:49:57Z)
- Tests run: Playwright: 40 passed (2026-12-13T03:49:57Z)
- Complete: P3 (2026-12-13T03:49:57Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-13T03:50:01Z` |
| End | `2026-12-13T03:56:12Z` |
| Wall clock | `6` |
| Wall clock (s) | `371` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 (2026-12-13T03:50:09Z)
- Complete: P4 (2026-12-13T03:50:09Z)

- P4 closed: 2026-12-13T03:56:12Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `16` |
| Total wall clock (s) | `962` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 19s (run 49063593060, 2026-12-13T03:56:28Z)
- Merged: PR #110 (2026-12-13T03:56:12Z)

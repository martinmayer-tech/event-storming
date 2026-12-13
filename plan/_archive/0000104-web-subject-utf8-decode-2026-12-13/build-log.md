---
title: "Build Log - 0000104-web-subject-utf8-decode"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000104-web-subject-utf8-decode

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000104-web-subject-utf8-decode` |
| Pipeline start | `2026-12-13T02:43:09Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-13T02:43:09Z` |
| End | `2026-12-13T02:43:45Z` |
| Wall clock | `0` |
| Wall clock (s) | `36` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Backlog: empty, nothing to pull in (2026-12-13T02:43:44Z)
- Adoption mode: standard-iterative, signal plan/_archive/ holds 0000001 to 0000103 (2026-12-13T02:43:45Z)
- P0 exchange (expected behaviour): Q: what should hold? / A: canvas-web reads the sub claim as UTF-8, as the server does. [source: agent, roadmap row 0000104] (2026-12-13T02:43:45Z)
- P0 exchange (acceptance check): Q: how does the run prove it? / A: a unit test, then a probe. [source: agent] (2026-12-13T02:43:45Z)
- P0 exchange (version): Q: version bump? / A: patch on canvas-web. The product follows to 0.24.59. [source: p0-start-version-bump] (2026-12-13T02:43:45Z)
- Skipped: Scope Lock self-check and Discovery Gate Checklist (light track) (2026-12-13T02:43:45Z)
- Design confirmed: agent (2026-12-13T02:43:45Z)
- Run speed: standard (2026-12-13T02:43:45Z)
- Complete: P0 (2026-12-13T02:43:45Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-13T02:43:45Z` |
| End | `2026-12-13T02:44:35Z` |
| Wall clock | `0` |
| Wall clock (s) | `50` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Consistency check: clean (2026-12-13T02:44:34Z)
- Complete: P1 (2026-12-13T02:44:35Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-13T02:44:35Z` |
| End | `2026-12-13T02:49:31Z` |
| Wall clock | `4` |
| Wall clock (s) | `296` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-13T02:44:41Z)
- GREEN: U1 (2026-12-13T02:44:56Z)
- Done: U1 (code, inline, none, 2026-12-13T02:44:56Z)
- Tests run: REQ-001: src/canvas-web/test/local-store.test.ts (2026-12-13T02:44:56Z)
- RED: U2 (2026-12-13T02:44:57Z)
- GREEN: U2 (2026-12-13T02:45:28Z)
- Done: U2 (content, inline, none, 2026-12-13T02:45:28Z)
- Tests run: full suite: 1205 passed, 0 failed (2026-12-13T02:49:31Z)
- Complete: P2 (2026-12-13T02:49:31Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-13T02:49:31Z` |
| End | `2026-12-13T02:50:54Z` |
| Wall clock | `1` |
| Wall clock (s) | `83` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: 4 edits in 1 cycle(s), prose-check exit 0 (2026-12-13T02:50:54Z)
- Tests run: Playwright: 40 passed (2026-12-13T02:50:54Z)
- Complete: P3 (2026-12-13T02:50:54Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-13T02:51:05Z` |
| End | `2026-12-13T02:56:15Z` |
| Wall clock | `5` |
| Wall clock (s) | `310` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1 (2026-12-13T02:51:05Z)
- Complete: P4 (2026-12-13T02:51:05Z)

- P4 closed: 2026-12-13T02:56:15Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `13` |
| Total wall clock (s) | `786` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 16s (run 49058501725, 2026-12-13T02:56:31Z)
- Merged: PR #106 (2026-12-13T02:56:15Z)

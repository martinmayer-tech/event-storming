---
title: "Build Log - 0000115-mcp-url-query-fragment"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000115-mcp-url-query-fragment

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000115-mcp-url-query-fragment` |
| Pipeline start | `2026-12-13T14:10:02Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-13T14:10:02Z` |
| End | `2026-12-13T14:10:29Z` |
| Wall clock | `0` |
| Wall clock (s) | `27` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Backlog: empty, nothing to pull in (2026-12-13T14:10:28Z)
- Adoption mode: standard-iterative, signal plan/_archive/ holds 0000001 to 0000114 (2026-12-13T14:10:28Z)
- P0 exchange (expected behaviour): Q: what should hold? / A: a base URL with a query, fragment, or user info fails the config check. [source: agent, roadmap row 0000115] (2026-12-13T14:10:28Z)
- P0 exchange (acceptance check): Q: how does the run prove it? / A: config tests, then a probe. [source: agent] (2026-12-13T14:10:28Z)
- P0 exchange (version): Q: version bump? / A: patch on agent-mcp. The product follows to 0.24.70. [source: p0-start-version-bump] (2026-12-13T14:10:29Z)
- Skipped: Scope Lock self-check and Discovery Gate Checklist (light track) (2026-12-13T14:10:29Z)
- Design confirmed: agent (2026-12-13T14:10:29Z)
- Run speed: standard (2026-12-13T14:10:29Z)
- Complete: P0 (2026-12-13T14:10:29Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-13T14:10:29Z` |
| End | `2026-12-13T14:11:11Z` |
| Wall clock | `0` |
| Wall clock (s) | `42` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Consistency check: clean (2026-12-13T14:11:11Z)
- Complete: P1 (2026-12-13T14:11:11Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-13T14:11:11Z` |
| End | `2026-12-13T14:17:43Z` |
| Wall clock | `6` |
| Wall clock (s) | `392` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-13T14:11:28Z)
- GREEN: U1 (2026-12-13T14:11:46Z)
- Done: U1 (code, inline, none, 2026-12-13T14:11:46Z)
- Tests run: REQ-001: test/config.test.ts, test/token-renewal.test.ts, test/bin.test.ts, repo/ (2026-12-13T14:11:46Z)
- RED: U2 (2026-12-13T14:11:46Z)
- GREEN: U2 (2026-12-13T14:12:22Z)
- Done: U2 (content, inline, none, 2026-12-13T14:12:22Z)
- Tests run: REQ-001: repo/, test/docs.test.ts, test/config-manifest.test.ts (2026-12-13T14:12:22Z)
- Tests run: full suite: 1234 passed, 0 failed (2026-12-13T14:17:43Z)
- Complete: P2 (2026-12-13T14:17:43Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-13T14:17:43Z` |
| End | `2026-12-13T14:19:29Z` |
| Wall clock | `1` |
| Wall clock (s) | `106` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Security review: plan/current/security-report.md, no critical or high finding (2026-12-13T14:18:09Z)
- Docs edit pass: 2 edits in 1 cycle(s), prose-check exit 0 (2026-12-13T14:19:29Z)
- Tests run: Playwright: 40 passed (2026-12-13T14:19:29Z)
- Complete: P3 (2026-12-13T14:19:29Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-13T14:19:29Z` |
| End | `2026-12-13T14:25:52Z` |
| Wall clock | `6` |
| Wall clock (s) | `383` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1 (2026-12-13T14:19:39Z)
- Complete: P4 (2026-12-13T14:19:39Z)

- P4 closed: 2026-12-13T14:25:52Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `15` |
| Total wall clock (s) | `950` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 14s (run 49120719267, 2026-12-13T14:26:08Z)
- Merged: PR #117 (2026-12-13T14:25:52Z)

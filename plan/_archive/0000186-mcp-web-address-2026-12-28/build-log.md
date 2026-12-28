---
title: "Build Log - 0000186-mcp-web-address"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000186-mcp-web-address

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000186-mcp-web-address` |
| Pipeline start | `2026-12-28T13:27:25Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-28T13:27:25Z` |
| End | `2026-12-28T13:27:54Z` |
| Wall clock | `0` |
| Wall clock (s) | `29` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: the human asked the MCP server to accept the web address of the app, with or without a scheme. The coordinator chose the web address over a new api subdomain, as that needs no DNS record. (2026-12-28T13:27:48Z)
- Choice: the web app serves /.well-known/event-storming.json with apiVersion v1, apiUrl, and syncUrl. The values come from VITE_SYNC_URL and VITE_API_URL, as the page uses them. (2026-12-28T13:27:48Z)
- Choice: nginx answers the file from a location block that the image build writes, as with the security headers. With no VITE_SYNC_URL it names the request host on port 1234, as the page does. (2026-12-28T13:27:48Z)
- Choice: the Vite dev and preview servers serve the same document through a plugin. The file holds no secret and caches for 300 seconds. (2026-12-28T13:27:48Z)
- Choice: the MCP server reads a bare host as https, and localhost or 127.0.0.1 as http. An explicit http address stays refused for any other host. (2026-12-28T13:27:48Z)
- Choice: at start the MCP server tries the address health route, then the discovery file, then sync plus the host. It exits with each tried address if all fail. (2026-12-28T13:27:48Z)
- Choice: the server follows a discovery file only to the same host or a subdomain of it. This rule is stricter than the registrable domain and needs no public suffix list. (2026-12-28T13:27:48Z)
- Choice: the discovery and health requests never carry the token. The resolver receives no token at all. (2026-12-28T13:27:48Z)
- Choice: an existing test starts the server on a closed port. It now expects a start failure that names the address, as the resolver needs a reachable server. (2026-12-28T13:27:53Z)
- Complete: P0 (2026-12-28T13:27:54Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-28T13:27:54Z` |
| End | `2026-12-28T13:27:54Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Four units. U1 is the discovery document in canvas-web, with the nginx block and the Vite plugin. U2 is the address forms in the MCP config. (2026-12-28T13:27:54Z)
- U3 is the start-up resolver, wired into main.ts, with the bin path from a web address. U4 is the docs, the ADR, and the end-to-end checks in the browser suite and the rehearsal. (2026-12-28T13:27:54Z)
- The lead builds all four in turn, test first. Helpers would need a stop after each failing test, which costs more than it saves here. (2026-12-28T13:27:54Z)
- Complete: P1 (2026-12-28T13:27:54Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-28T13:27:54Z` |
| End | `2026-12-28T13:36:53Z` |
| Wall clock | `8` |
| Wall clock (s) | `539` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline on main at f73d9e2: the suites passed in CI on PR 214. The lead runs each touched suite again before the push. (2026-12-28T13:27:59Z)
- RED: U1 (code, 2026-12-28T13:28:43Z)
- U1 RED: discovery.test.ts fails to load. canvas-web has no discovery module, no nginx block, and no Vite plugin for the discovery file. (2026-12-28T13:28:43Z)
- GREEN: U1 (code, 2026-12-28T13:29:30Z)
- U1 GREEN: discovery.test.ts passes 11 of 11 and canvas-web tsc exits 0. A local nginx 1.30.9 container served the file as application/json with the policy and the cache header. (2026-12-28T13:29:30Z)
- Done: U1 (code, inline, none, 2026-12-28T13:29:30Z)
- RED: U2 (code, 2026-12-28T13:29:56Z)
- U2 RED: address.test.ts fails 9 of 18. The config refuses every address with no scheme, so bare domain and local forms stop the start. (2026-12-28T13:29:56Z)
- GREEN: U2 (code, 2026-12-28T13:30:12Z)
- U2 GREEN: address.test.ts passes 18 of 18 and config.test.ts still passes, 40 of 40 together. agent-mcp tsc exits 0. normaliseAddress adds the left-out scheme. (2026-12-28T13:30:12Z)
- Done: U2 (code, inline, none, 2026-12-28T13:30:12Z)
- RED: U3 (code, 2026-12-28T13:31:26Z)
- U3 RED: resolve.test.ts fails to load, as no resolver exists. The bundle 5 path fails from a web address with 200 invalid-response, and the closed-port start does not exit. (2026-12-28T13:31:26Z)
- GREEN: U3 (code, 2026-12-28T13:32:05Z)
- U3 GREEN: resolve, bundle5-path, config, and address tests pass 59 of 59, and tsc exits 0. The bin starts from a bare web address and sends no token to it. (2026-12-28T13:32:05Z)
- Done: U3 (code, inline, none, 2026-12-28T13:32:05Z)
- RED: U4 (code, 2026-12-28T13:33:19Z)
- U4 RED: docs.test.ts fails 2 of 12, as the guide names the sync address and has no address table. discovery.test.ts fails 1 of 12. (2026-12-28T13:33:19Z)
- U4 RED cause: a local vite preview served the file without the policy headers. The plugin middleware runs before the preview headers. U4 also adds a browser spec and a rehearsal check that CI runs. (2026-12-28T13:33:19Z)
- GREEN: U4 (code, 2026-12-28T13:34:23Z)
- U4 GREEN: docs.test.ts passes 12 of 12 and discovery.test.ts 12 of 12. Preview now sends the policy headers on the file. The guide has the address table and ADR-0196. (2026-12-28T13:34:23Z)
- Done: U4 (code, inline, none, 2026-12-28T13:34:23Z)
- Records: canvas-web 0.44.0, agent-mcp 0.23.0, e2e 0.37.0, and product 0.44.0. ADR-0196, the coverage counts, the contracts, the guide, and the changelog follow. (2026-12-28T13:36:53Z)
- Complete: P2 (2026-12-28T13:36:53Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-28T13:36:53Z` |
| End | `2026-12-28T13:40:03Z` |
| Wall clock | `3` |
| Wall clock (s) | `190` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3: every Vitest suite passes. board-model 366, canvas-web 801, agent-mcp 238, e2e 173, and sync-server 522 with 115 PostgreSQL cases skipped locally. (2026-12-28T13:40:03Z)
- P3: lint and all five type checks exit 0. prose-check and docs-check exit 0. The guide's word limit rose to 3,700 for the Addresses section. (2026-12-28T13:40:03Z)
- P3: CI runs the new browser spec, the rehearsal check, every Playwright spec, and the Performance gate. (2026-12-28T13:40:03Z)
- Complete: P3 (2026-12-28T13:40:03Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-28T13:40:03Z` |
| End | `2026-12-28T13:49:34Z` |
| Wall clock | `9` |
| Wall clock (s) | `571` |
| Model tier | primary |
| Skills loaded | ravintio-north-star,ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Note: build-log-check found an early P1 Complete. The requirement files landed in the P2 commit, after P1 closed, since P1 only logged the plan. The squash removes that branch history, so the check then skips. (2026-12-28T13:40:19Z)
- Opened PR 215 with one commit over origin/main at f73d9e2. (2026-12-28T13:40:53Z)
- CI passed every check on PR 215, including the three browsers, the Performance gate, and the production rehearsal. (2026-12-28T13:49:30Z)
- Merged PR 215 as b670d6e. The close run on main follows. (2026-12-28T13:49:42Z)
- Complete: P4 (2026-12-28T13:57:47Z)

- P4 closed: 2026-12-28T13:49:34Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `22` |
| Total wall clock (s) | `1329` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 21s (run 52307299897, 2026-12-28T13:57:48Z)
- Merged: PR #215 (2026-12-28T13:49:34Z)

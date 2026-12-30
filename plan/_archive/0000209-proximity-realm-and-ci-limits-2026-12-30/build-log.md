---
title: "Build Log - 0000209-proximity-realm-and-ci-limits"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000209-proximity-realm-and-ci-limits

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000209-proximity-realm-and-ci-limits` |
| Pipeline start | `2026-12-30T14:27:59Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T14:27:59Z` |
| End | `2026-12-30T14:28:38Z` |
| Wall clock | `0` |
| Wall clock (s) | `39` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: three gaps after the twentieth goal report. The server realm lacks event-storming-backend, CI jobs have no time limit, and CI pulls the proximity image each run. (2026-12-30T14:28:37Z)
- Choice: proximity-setup.sh adds both realm parts to a running realm, as team-setup.sh adds the team client. setup.sh writes the secret on a new server. (2026-12-30T14:28:37Z)
- Choice: the sync server takes its proximity settings only when PROXIMITY_PUBLIC_URL and PROXIMITY_CLIENT_SECRET are both set. A written secret alone leaves voice and chat off. (2026-12-30T14:28:38Z)
- Choice: CI saves the built proximity-server image with docker save under a key from the pinned commit. A hit loads it and skips the build and its pulls. (2026-12-30T14:28:38Z)
- Choice: ADR-0213 takes the changes. No new ADR, because the design of ADR-0213 stands. (2026-12-30T14:28:38Z)
- Complete: P0 (2026-12-30T14:28:38Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T14:28:38Z` |
| End | `2026-12-30T14:28:38Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Three requirements live in plan/current/requirements. The lead builds every unit inline, test first, with no helper. (2026-12-30T14:28:38Z)
- U1 is the realm and its script, U2 the CI time limits, and U3 the proximity image cache. U4 is the docs and the records. (2026-12-30T14:28:38Z)
- Complete: P1 (2026-12-30T14:28:38Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T14:28:38Z` |
| End | `2026-12-30T14:52:47Z` |
| Wall clock | `24` |
| Wall clock (s) | `1449` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2026-12-30T14:29:52Z)
- U1 RED: server.test.ts fails 10 of 54. The realm has no backend client, setup.sh writes no proximity secret, and proximity-setup.sh is missing. (2026-12-30T14:29:52Z)
- GREEN: U1 (code, 2026-12-30T14:32:25Z)
- U1 GREEN: server.test.ts passes 54 of 54. In a scratch Keycloak with the server realm, event-storming-backend got a token with aud proximity-chat and no roles. (2026-12-30T14:32:31Z)
- The same held after proximity-setup.sh added both parts to a running realm, and after a second run. (2026-12-30T14:32:31Z)
- Self-correction: kcadm gave the new service account the default realm roles. proximity-setup.sh now removes them, so the token matches the realm file. (2026-12-30T14:32:31Z)
- Done: U1 (code, inline, none, 2026-12-30T14:32:32Z)
- RED: U2 (config, 2026-12-30T14:34:17Z)
- RED: U3 (config, 2026-12-30T14:34:18Z)
- U2 and U3 RED: ci-limits.test.ts fails 3 of 5. No job sets timeout-minutes, and the e2e and compose jobs build the proximity image each run. (2026-12-30T14:34:18Z)
- GREEN: U2 (config, 2026-12-30T14:52:45Z)
- GREEN: U3 (config, 2026-12-30T14:52:45Z)
- U2 and U3 GREEN: ci-limits.test.ts passes 6 of 6. A composite action loads the cached proximity image, or builds it with retries and saves it. (2026-12-30T14:52:45Z)
- Done: U2 (config, inline, none, 2026-12-30T14:52:45Z)
- Done: U3 (config, inline, none, 2026-12-30T14:52:45Z)
- The proximity session's review added work. proximity-setup.sh keeps an existing client's secret, and sets fullScopeAllowed false. (2026-12-30T14:52:45Z)
- A real Keycloak passed every path of proximity-setup.sh: a new realm twice, a missing client, a client made elsewhere, and two secrets that differ. (2026-12-30T14:52:45Z)
- The pin moved to 46b31dd. Its packed SDK, 0.88.1, differs from 0.88.0 in the version field only, and 0.88.0 repacks byte for byte. (2026-12-30T14:52:45Z)
- PROXIMITY_CONTEXT overrides the build context and skips the cache. The monitor needs a 401 from the chat address while voice and chat are on. (2026-12-30T14:52:46Z)
- The panels say when the space is full or a person holds too many tabs. Voice lists each person once, and an agent named with @ shows as Agent. (2026-12-30T14:52:46Z)
- Self-correction: an undo to 0.48.0 keeps the canvas_snapshots table, so migration 011 failed on the next update. It now runs again safely. (2026-12-30T14:52:46Z)
- RED: U4 (docs, 2026-12-30T14:52:46Z)
- U4 RED: the guide still sent people to the proximity repository's secret, and ADR-0213 named the secret as the only switch. (2026-12-30T14:52:46Z)
- GREEN: U4 (docs, 2026-12-30T14:52:47Z)
- U4 GREEN: the guide covers the outage order, the checks, and the undo. ADR-0213, the agent guide, the coverage pages, and the versions match. (2026-12-30T14:52:47Z)
- Done: U4 (docs, inline, none, 2026-12-30T14:52:47Z)
- Complete: P2 (2026-12-30T14:52:47Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T14:52:47Z` |
| End | `2026-12-30T14:53:15Z` |
| Wall clock | `0` |
| Wall clock (s) | `28` |
| Model tier | primary |
| Skills loaded | ravintio-validate |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P3 checks: board-model 570, agent-mcp 320, canvas-web 958, e2e vitest 216, and sync-server 752 with 8 skipped on a scratch PostgreSQL. eslint and tsc pass. (2026-12-30T14:53:15Z)
- Two snapshots.test.tsx cases failed once under load in the full canvas-web run. The file passed 3 of 3 runs alone, and this change touches no snapshot code. (2026-12-30T14:53:15Z)
- Not tested: the full undo of 0.57.0 on a server, and a full space in a browser. The undo's migration path and the panel texts have tests. (2026-12-30T14:53:15Z)
- P3 accepted: docs-check and prose-check pass. (2026-12-30T14:53:15Z)
- Complete: P3 (2026-12-30T14:53:15Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T14:53:15Z` |
| End | `2026-12-30T15:17:32Z` |
| Wall clock | `24` |
| Wall clock (s) | `1457` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Second review: proximity-setup.sh makes the client in one call, and each run fixes the scope, the mapper, and the roles. A real Keycloak passed a halfway rerun. (2026-12-30T15:00:43Z)
- The guide stops the service before each down, uses sudo for /srv/proximity, and empties the 0.57.0 address. It adds the missing checks and the service undo. (2026-12-30T15:00:43Z)
- Merged as 6b8be3a3 in PR 249. The proximity session reviewed it twice, and CI passed on the final head in 7 minutes. (2026-12-30T15:18:28Z)
- Complete: P4 (2026-12-30T15:18:28Z)

- P4 closed: 2026-12-30T15:17:32Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `49` |
| Total wall clock (s) | `2973` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `4` |
| Phases skipped | `none` |
- CI duration: 26s (run 52776668437, 2026-12-30T15:18:34Z)
- Merged: PR #249 (2026-12-30T15:17:32Z)

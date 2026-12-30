---
title: "Build Log - 0000207-proximity-voice-and-chat"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000207-proximity-voice-and-chat

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000207-proximity-voice-and-chat` |
| Pipeline start | `2026-12-30T11:37:53Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-30T11:37:53Z` |
| End | `2026-12-30T11:37:53Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Scope: bundle 7 of the twentieth goal moves voice and chat to the proximity service and removes the old code (human, 2026-12-30). (2026-12-30T11:37:53Z)
- Record: the run kept no log, so the lead of the final pass wrote this one from the commit times. (2026-12-30T11:37:53Z)
- Complete: P0 (2026-12-30T11:37:53Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-30T11:37:53Z` |
| End | `2026-12-30T11:37:53Z` |
| Wall clock | `0` |
| Wall clock (s) | `0` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Four requirements follow rows 1 to 4 of the proximity plan: the SDK and ticket route, voice, chat, and the server files. (2026-12-30T11:37:53Z)
- Complete: P1 (2026-12-30T11:37:53Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-30T11:37:53Z` |
| End | `2026-12-30T11:54:46Z` |
| Wall clock | `16` |
| Wall clock (s) | `1013` |
| Model tier | primary |
| Skills loaded | ravintio-build |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Row 1: the vendored MIT SDK and the ticket route landed in b6dc4ae. (2026-12-30T11:37:53Z)
- Row 2: voice through the proximity service landed in 477f403. (2026-12-30T11:38:16Z)
- Row 4: the server files and the guide landed in 6b53708. The north-star edits landed in a65a993. (2026-12-30T11:38:26Z)
- Row 3: chat through the proximity service landed in c391b3d, with the Chat section of ADR-0213. (2026-12-30T11:54:46Z)
- Complete: P2 (2026-12-30T11:54:46Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-30T11:54:46Z` |
| End | `2026-12-30T12:51:09Z` |
| Wall clock | `56` |
| Wall clock (s) | `3383` |
| Model tier | primary |
| Skills loaded | ravintio-validate |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-correction: the board-model coverage doc still counted the four removed voice tests. It now reads 570. (2026-12-30T11:56:59Z)
- Self-correction: read_chat said a server restart clears chat. It now names a restart of the proximity service. (2026-12-30T11:57:59Z)
- Self-correction: proximity-full-path.spec.ts found an agent post listed before people's earlier messages. The server now numbers the space first. (2026-12-30T12:04:00Z)
- Check: four proximity specs passed 9 of 9 in local Chromium, with Keycloak, LiveKit, and the service on spare ports. (2026-12-30T12:04:00Z)
- Self-correction: CI found shared-changes.spec.ts routing the proximity socket through its sync gate. The gate now takes the sync port only. (2026-12-30T12:31:00Z)
- Self-correction: public.ecr.aws answered 429 to the proximity image pulls in CI. The build steps now try again. (2026-12-30T12:32:00Z)
- Check: PR 246 passed every CI job on three browsers, after one rerun of a shard that hit the registry limit. (2026-12-30T12:51:09Z)
- Complete: P3 (2026-12-30T12:51:09Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-30T12:51:09Z` |
| End | `2026-12-30T12:52:18Z` |
| Wall clock | `1` |
| Wall clock (s) | `69` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- P4: bundles 5 to 8 squash-merged as PR 246. (2026-12-30T12:52:18Z)
- Complete: P4 (2026-12-30T12:52:18Z)

---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `74` |
| Total wall clock (s) | `4465` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `5` |
| Phases skipped | `none` |
- CI duration: 638s (run 52750637445, 2026-12-30T12:54:38Z)
- Merged: PR #246 (2026-12-30T12:52:18Z)

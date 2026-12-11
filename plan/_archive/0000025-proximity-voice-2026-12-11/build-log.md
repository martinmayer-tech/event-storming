---
title: "Build Log - 0000025-proximity-voice"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000025-proximity-voice

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000025-proximity-voice` |
| Pipeline start | `2026-12-11T04:35:40Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-11T04:35:40Z` |
| End | `2026-12-11T04:37:59Z` |
| Wall clock | `2` |
| Wall clock (s) | `139` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started a clean-clone run of pnpm install and pnpm test with PostgreSQL, output in the session scratchpad as baseline-0000025.txt (2026-12-11T04:35:55Z)
- Backlog: pulled in 0000025, the source of this row. No other entry is open (2026-12-11T04:36:45Z)
- P0 exchange (topology): Q: how does audio travel? / A: peer to peer between browsers over WebRTC, through coturn when a direct path fails. Audio never passes the sync server. [source: north-star stack] (2026-12-11T04:37:13Z)
- P0 exchange (proximity): Q: who hears whom? / A: a person in voice connects to other people in voice within 1,000 canvas units of their view centre, at most 6 nearest. A link drops past 1,200 units, so a small pan does not flap. [source: agent] (2026-12-11T04:37:13Z)
- P0 exchange (signalling): Q: how do browsers find each other? / A: stateless messages over the Hocuspocus connection. The server keeps a voice roster in memory with a peer id and the view centre. It relays offers, answers, and candidates to one named peer. [source: north-star stack] (2026-12-11T04:37:18Z)
- P0 exchange (roles): Q: who may join voice? / A: every person with access, viewers included. Agent connections cannot join, because they hold no audio device. Text chat stays the agent channel. [source: agent] (2026-12-11T04:37:18Z)
- P0 exchange (TURN): Q: how do browsers get TURN access? / A: a person-only route returns ICE servers with a TURN credential that lasts 1 hour, made from a shared secret. Compose runs coturn with a local default secret, as it does for PostgreSQL. [source: agent] (2026-12-11T04:37:18Z)
- P0 exchange (consent): Q: when does the microphone open? / A: only after the person presses Join voice and the browser grants access. Leave voice stops every track. Nothing records audio. [source: agent] (2026-12-11T04:37:18Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. board-model S 1, sync-server L 4, canvas-web L 4, e2e M 2, Compose S 1. 12 of 14 points. [source: agent] (2026-12-11T04:37:18Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.16.0. A new route, new stateless messages, a new panel, and a new Compose service. No API breaks. [source: p0-start-version-bump] (2026-12-11T04:37:18Z)
- Scope Lock (happy path): two people near each other join voice and connect, and each panel lists the other under Talking with. [source: agent] (2026-12-11T04:37:18Z)
- Scope Lock (first-run path): a person who has not joined sees a Join voice button and a note that voice reaches people near their view. No microphone opens. [source: agent] (2026-12-11T04:37:18Z)
- Scope Lock (error path): a refused microphone shows Microphone blocked. A full roster of 50 shows Voice is full. An agent token on the ICE route gets 403 forbidden. [source: agent] (2026-12-11T04:37:18Z)
- Scope Lock (cross-session continuity): a reload leaves voice. The person presses Join voice again. The roster lives in memory and ends at a server restart. [source: agent] (2026-12-11T04:37:18Z)
- Complete: P0 (2026-12-11T04:37:59Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-11T04:38:02Z` |
| End | `2026-12-11T04:41:56Z` |
| Wall clock | `3` |
| Wall clock (s) | `234` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: clean clone passed 888 and skipped 1, with no failure (2026-12-11T04:41:51Z)
- Complete: P1 (2026-12-11T04:41:56Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-11T04:41:56Z` |
| End | `2026-12-11T05:08:10Z` |
| Wall clock | `26` |
| Wall clock (s) | `1574` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-11T04:42:12Z)
- GREEN: U1 (2026-12-11T04:43:22Z)
- Done: U1 (code, inline, none, 2026-12-11T04:43:22Z)
- Tests run: REQ-001: src/board-model/test/voice.test.ts and the board-model suite (2026-12-11T04:43:22Z)
- RED: U2 (2026-12-11T04:43:58Z)
- GREEN: U2 (2026-12-11T04:44:33Z)
- Done: U2 (code, inline, none, 2026-12-11T04:44:33Z)
- Tests run: REQ-002: src/sync-server/test/voice-roster.test.ts (2026-12-11T04:44:33Z)
- RED: U3 (2026-12-11T04:45:49Z)
- GREEN: U3 (2026-12-11T04:47:57Z)
- Done: U3 (code, inline, none, 2026-12-11T04:47:57Z)
- Tests run: REQ-002: src/sync-server/test/voice-signalling.test.ts and the sync-server suite. canvas-api.test.ts fails on the ICE route in the P1 spec until U4 adds it (2026-12-11T04:47:57Z)
- RED: U4 (2026-12-11T04:48:28Z)
- GREEN: U4 (2026-12-11T04:51:28Z)
- Done: U4 (code, inline, none, 2026-12-11T04:51:28Z)
- Tests run: REQ-003: src/sync-server/test/ice-servers.test.ts, main.test.ts, canvas-api.test.ts, src/e2e/auth/realm.test.ts, and the sync-server suite (2026-12-11T04:51:28Z)
- RED: U5 (2026-12-11T04:54:14Z)
- GREEN: U5 (2026-12-11T04:56:54Z)
- Done: U5 (code, inline, none, 2026-12-11T04:56:54Z)
- Tests run: REQ-004: src/canvas-web/test/voice-manager.test.ts, voice-panel.test.tsx, and the canvas-web suite (223 passed) (2026-12-11T04:56:54Z)
- RED: U6 (2026-12-11T04:57:21Z)
- GREEN: U6 (2026-12-11T04:58:49Z)
- Done: U6 (code, inline, none, 2026-12-11T04:58:49Z)
- Tests run: REQ-004: src/e2e/tests/voice.spec.ts and the Playwright suite (34 passed) (2026-12-11T04:58:49Z)
- RED: U7 (2026-12-11T05:03:40Z)
- GREEN: U7 (2026-12-11T05:03:44Z)
- Done: U7 (content, inline, none, 2026-12-11T05:03:44Z)
- Tests run: docs: docs-check.mjs ship --base origin/main ok, docs-check.mjs check ok, and prose-check.mjs over 16 changed docs ok (2026-12-11T05:03:44Z)
- Tests run: full suite: 915 passed, 0 failed (2026-12-11T05:07:37Z)
- Rework: REQ-004 (U5): the page answered an offer from any roster peer, so a far peer could open a link to the microphone. It now answers only a peer that chooseVoiceLinks picks. (2026-12-11T05:07:57Z)
- Tests run: REQ-004: src/canvas-web suite (224 passed) and src/e2e/tests/voice.spec.ts (2026-12-11T05:07:57Z)
- Complete: P2 (2026-12-11T05:08:10Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-11T05:08:10Z` |
| End | `2026-12-11T05:15:23Z` |
| Wall clock | `7` |
| Wall clock (s) | `433` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Verification: 12 criteria verified, 0 not-verifiable. coturn pulled and relayed a link. (2026-12-11T05:13:32Z)
- Security: low overall. 0 critical, 0 high, 0 medium. S-002 fixed in the P2 rework. (2026-12-11T05:14:09Z)
- Docs edit pass: 12 edits in 4 docs, 2 cycles, prose-check exit 0. Trimmed facts stay in openapi.yaml and ADR-0018, ADR-0023, and ADR-0035. (2026-12-11T05:15:11Z)
- Accepted: every criterion verified and no open critical or high finding. (2026-12-11T05:15:23Z)
- Complete: P3 (2026-12-11T05:15:23Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-11T05:15:28Z` |
| End | `2026-12-11T05:58:22Z` |
| Wall clock | `42` |
| Wall clock (s) | `2574` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1 (the voice offer check in U5) (2026-12-11T05:15:41Z)
- Complete: P4 (2026-12-11T05:15:41Z)

- P4 closed: 2026-12-11T05:58:22Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `82` |
| Total wall clock (s) | `4962` |
| Total agents spawned | `0` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `0` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- Rework: REQ-004 (P4-ci): End-to-end tests failed in pan-zoom.spec.ts. The Voice button wrapped the CI header, so the drag at y 400 fell below the viewport. drag() now scrolls the canvas fully into view (2026-12-11T05:24:05Z)
- Deviation: the agent restored the archived design and plan/.orchestrator-active for the CI fix, so the design guard checked the edit, then removed both (2026-12-11T05:24:05Z)
- Rework: REQ-004 (P4-ci): End-to-end tests failed in keyboard.spec.ts. The Command add and its edit fell outside the 5 s history merge window on CI. The Hotspot add now follows the edit, and canvasPixels scrolls to the top before each shot (2026-12-11T05:38:08Z)
- Deviation: the agent again restored the archived design and plan/.orchestrator-active for this CI fix, then removed both (2026-12-11T05:38:08Z)
- CI duration: 19s (run 48722158180, 2026-12-11T05:58:32Z)
- Merged: PR #24 (2026-12-11T05:58:22Z)

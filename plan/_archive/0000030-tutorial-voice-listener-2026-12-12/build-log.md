---
title: "Build Log - 0000030-tutorial-voice-listener"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000030-tutorial-voice-listener

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000030-tutorial-voice-listener` |
| Pipeline start | `2026-12-12T00:36:29Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-12T00:36:29Z` |
| End | `2026-12-12T00:40:01Z` |
| Wall clock | `3` |
| Wall clock (s) | `212` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: first clean-clone run failed with `vitest: not found` (no install). Restarted with `pnpm install --frozen-lockfile` and a local PostgreSQL 16, output in the scratchpad as baseline-0000030.txt (2026-12-12T00:38:39Z)
- Backlog: empty, nothing to pick up (2026-12-12T00:38:39Z)
- Adoption mode: standard-iterative, signal `plan/_archive/` holds 0000001 to 0000029 (2026-12-12T00:38:39Z)
- P0 exchange (signal): Q: how does the learner's browser know a second person hears it? / A: from WebRTC stats. A receiver sends RTCP receiver reports for the audio it gets. The sender then holds an audio `remote-inbound-rtp` record. A Chromium spike with fake media showed the record about 3 s after `connected`. [source: agent, spike] (2026-12-12T00:39:21Z)
- P0 exchange (options): Q: stats, a listener acknowledgement signal, or a connected link? / A: stats. A connected link proves no audio arrived. An acknowledgement needs a new signal shape that any peer can forge. Stats need no protocol or server change. [source: agent, ADR-0036] (2026-12-12T00:39:21Z)
- P0 exchange (muted): Q: does a muted learner count as heard? / A: no. A muted track still sends silence, so the check also needs the learner unmuted. [source: agent] (2026-12-12T00:39:21Z)
- P0 exchange (state): Q: event or current state? / A: current state. Events slice from the step start, so a listener found before the step would be lost. `TutorialActivity` gains `heard` beside `people`, which is already current state. The `voice-joined` event and `onVoiceJoined` go, because nothing else reads them. [source: ADR-0040, agent] (2026-12-12T00:39:21Z)
- P0 exchange (alone): Q: can a lone learner finish? / A: yes, with **Skip step**, which every checked step keeps. The step text asks the learner to bring a second person near. [source: 0000029 design, agent] (2026-12-12T00:39:21Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. canvas-web M 2, e2e S 1, docs S 1. 4 of 14 points. [source: agent] (2026-12-12T00:39:21Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.21.0. The step check changes and no API or stored format changes. [source: p0-start-version-bump] (2026-12-12T00:39:21Z)
- Scope Lock (happy path): two people join voice within 1,000 units with the learner unmuted. The voice step shows "Step complete" once the other browser reports the audio. [source: agent]
- Scope Lock (first-run path): a learner alone in voice sees "Not done yet" and the hint to bring a second person near. **Skip step** stays. [source: agent]
- Scope Lock (error path): a blocked microphone, a failed stats call, or a muted learner leaves the step incomplete with no error. The voice panel keeps its own error text. [source: agent]
- Scope Lock (cross-session continuity): a reload restores the step from saved progress. The learner joins voice again, because the heard state lives in page memory only. Row 0000031 covers stored actions. [source: agent]
Scope Lock complete. All four scenario paths captured.
- Design confirmed: agent (2026-12-12T00:39:54Z)
- Run speed: standard (2026-12-12T00:39:54Z)
- Complete: P0 (2026-12-12T00:40:01Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-12T00:40:03Z` |
| End | `2026-12-12T00:41:50Z` |
| Wall clock | `1` |
| Wall clock (s) | `107` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: 962 passed, 1 skipped, 0 failed in the clean clone (2026-12-12T00:41:50Z) (2026-12-12T00:41:50Z)
- Consistency check: clean (2026-12-12T00:41:50Z) (2026-12-12T00:41:50Z)
- Complete: P1 (2026-12-12T00:41:50Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-12T00:41:53Z` |
| End | `2026-12-12T00:52:07Z` |
| Wall clock | `10` |
| Wall clock (s) | `614` |
| Model tier | primary |
| Skills loaded | ravintio-implement,ravintio-test-writer,ravintio-implementer,ravintio-refactor |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-12T00:42:25Z)
- GREEN: U1 (2026-12-12T00:43:01Z)
- Done: U1 (code, inline, none, 2026-12-12T00:43:01Z)
- Tests run: REQ-001: src/canvas-web/test/voice-manager.test.ts, src/canvas-web/test/voice-panel.test.tsx, 16 passed (2026-12-12T00:43:01Z)
- RED: U2 (2026-12-12T00:43:29Z)
- GREEN: U2 (2026-12-12T00:43:53Z)
- Done: U2 (code, inline, none, 2026-12-12T00:43:53Z)
- Tests run: REQ-002: tutorial, tutorial-panel, voice-manager, voice-panel, and canvas-page tests, 65 passed (2026-12-12T00:43:54Z)
- Deviation: U2 replaces onVoiceJoined with the pure isVoiceHeard(state). CanvasPage subscribes to the manager and reads it. Units ran inline, as in 0000029, because each is a small change in one component. (2026-12-12T00:43:54Z)
- RED: U3 (2026-12-12T00:44:43Z)
- Rework: REQ-002 (U2): the browser test found that leaving voice cleared heard and disabled Next. CanvasPage now keeps the first heard state through onceVoiceHeard, with unit tests. (2026-12-12T00:46:36Z)
- GREEN: U3 (2026-12-12T00:47:14Z)
- Done: U3 (code, inline, none, 2026-12-12T00:47:14Z)
- Tests run: REQ-002: src/e2e/tests/tutorial.spec.ts 4 passed, src/e2e/tests/voice.spec.ts passed, canvas-web voice and tutorial tests 64 passed. U3 ran RED against a mutation that always completed the voice step. (2026-12-12T00:47:14Z)
- Deviation: the page keeps the first heard state, so Leave voice never undoes the voice step. ADR-0043, REQ-002, design.md, and the glossary record it. (2026-12-12T00:47:31Z)
- RED: U4 (2026-12-12T00:47:35Z)
- GREEN: U4 (2026-12-12T00:48:06Z)
- Done: U4 (content, inline, none, 2026-12-12T00:48:06Z)
- Tests run: full suite: 971 passed, 0 failed, 1 skipped in the clean clone (2026-12-12T00:52:07Z)
- Complete: P2 (2026-12-12T00:52:07Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-12T00:52:10Z` |
| End | `2026-12-12T01:02:55Z` |
| Wall clock | `10` |
| Wall clock (s) | `645` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: 1 cycle, subagent at the primary tier over 9 changed docs. 8 edits in README.md, ADR-0041, ADR-0043, the changelog, and the canvas-web interface contract. prose-check exit 0. (2026-12-12T01:02:05Z)
- Checks: lint, typecheck, and build pass. Archetype gates: none installed. Library audit: no new dependency. Clean clone: 971 passed, 1 skipped, 0 failed, no new failures against the baseline. Playwright: 38 passed. Self-correction cycles: 0. (2026-12-12T01:02:05Z)
- Accepted: 6 of 6 criteria verified or covered, no open critical or high finding (2026-12-12T01:02:55Z)
- Complete: P3 (2026-12-12T01:02:55Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-12T01:03:00Z` |
| End | `2026-12-12T01:14:24Z` |
| Wall clock | `11` |
| Wall clock (s) | `684` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 in P3. 1 rework in P2 on REQ-002. (2026-12-12T01:03:05Z)
- Complete: P4 (2026-12-12T01:03:05Z)

- P4 closed: 2026-12-12T01:14:24Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `37` |
| Total wall clock (s) | `2275` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 19s (run 48910340609, 2026-12-12T01:14:43Z)
- Merged: PR #31 (2026-12-12T01:14:24Z)

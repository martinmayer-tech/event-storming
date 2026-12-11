---
title: "Build Log - 0000029-tutorial-proximity"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000029-tutorial-proximity

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000029-tutorial-proximity` |
| Pipeline start | `2026-12-11T22:59:14Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:59:14Z` |
| End | `2026-12-11T23:00:06Z` |
| Wall clock | `0` |
| Wall clock (s) | `52` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started in a clean clone, output in the scratchpad as baseline-0000029.txt (2026-12-11T22:59:46Z)
- Backlog: empty, nothing to pick up (2026-12-11T22:59:47Z)
- P0 exchange (steps): Q: which steps teach proximity? / A: three steps in a Proximity section before the finish. An intro, then send a chat message and join voice. [source: north star, roadmap row] (2026-12-11T22:59:47Z)
- P0 exchange (signals): Q: how do the steps see chat and voice? / A: two new tutorial events. ChatPanel reports a sent message, and the page reports the voice manager reaching joined. [source: ADR-0040] (2026-12-11T22:59:47Z)
- P0 exchange (nearby): Q: must a second person hear the learner? / A: no. A step completes on the learner's own action, so a lone learner can finish. The step text explains the 1,000-unit reach. [source: agent] (2026-12-11T22:59:47Z)
- P0 exchange (microphone): Q: does the tutorial open a microphone? / A: no. Only the learner's own Join voice press opens it, as ADR-0036 sets. [source: ADR-0036] (2026-12-11T22:59:47Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. canvas-web M 3, e2e S 1. 4 of 14 points. [source: agent] (2026-12-11T22:59:47Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.20.0. New steps and no API or stored format change. [source: p0-start-version-bump] (2026-12-11T22:59:47Z)
- Scope Lock (first-run path): a learner at the history step moves on to the Proximity section. [source: agent] (2026-12-11T22:59:47Z)
- Scope Lock (error path): a refused chat message or a blocked microphone leaves the step open, and Skip step stays. [source: agent] (2026-12-11T22:59:47Z)
- Scope Lock (cross-session continuity): a reload resumes at the saved step. Events from before the reload do not count. [source: agent] (2026-12-11T22:59:47Z)
- Scope Lock (happy path): the learner sends a chat message near their view, then joins voice. [source: agent] (2026-12-11T22:59:47Z)
- Run speed: standard (2026-12-11T23:00:06Z)
- Design confirmed: agent (2026-12-11T23:00:06Z)
- Complete: P0 (2026-12-11T23:00:06Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-11T23:00:25Z` |
| End | `2026-12-11T23:01:10Z` |
| Wall clock | `0` |
| Wall clock (s) | `45` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P1 (2026-12-11T23:01:10Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-11T23:01:10Z` |
| End | `2026-12-11T23:08:39Z` |
| Wall clock | `7` |
| Wall clock (s) | `449` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-11T23:01:20Z)
- GREEN: U1 (2026-12-11T23:01:37Z)
- Done: U1 (code, inline, none, 2026-12-11T23:01:37Z)
- Tests run: REQ-001: src/canvas-web/test/tutorial.test.ts, 23 passed (2026-12-11T23:01:37Z)
- RED: U2 (2026-12-11T23:02:05Z)
- GREEN: U2 (2026-12-11T23:02:33Z)
- Done: U2 (code, inline, none, 2026-12-11T23:02:33Z)
- Deviation: U2 added onVoiceJoined to voice.ts with a test in voice-manager.test.ts, so the page logic has a unit test. The execution plan lists both. (2026-12-11T23:02:33Z)
- Tests run: REQ-002, REQ-003: chat-panel, voice-manager, voice-panel, canvas-page, and tutorial-panel tests, 42 passed (2026-12-11T23:02:33Z)
- Baseline: 956 passed, 1 skipped, 0 failed in the clean clone (2026-12-11T23:02:37Z)
- RED: U3 (2026-12-11T23:03:23Z)
- U3 note: the spec ran RED against a mutation that never completed the voice step, then GREEN after the revert. Playwright refused launchOptions in a describe group, so the fake media flags sit at the top of the file. A bulk count edit set the 0000028 end to step 23. The agent set it to step 20, the Proximity intro. (2026-12-11T23:04:12Z)
- GREEN: U3 (2026-12-11T23:04:12Z)
- Done: U3 (code, inline, none, 2026-12-11T23:04:12Z)
- Tests run: REQ-002, REQ-003: src/e2e/tests/tutorial.spec.ts, 4 passed (2026-12-11T23:04:12Z)
- RED: U4 (2026-12-11T23:04:34Z)
- Deviation: U4 also adds the 0000028 onInvite and onOpen props to the canvas-web interface contract, which that run missed (2026-12-11T23:04:34Z)
- GREEN: U4 (2026-12-11T23:05:03Z)
- Done: U4 (content, inline, none, 2026-12-11T23:05:03Z)
- Tests run: full suite: 962 passed, 0 failed, 1 skipped (2026-12-11T23:08:38Z)
- Complete: P2 (2026-12-11T23:08:39Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-11T23:08:39Z` |
| End | `2026-12-11T23:12:12Z` |
| Wall clock | `3` |
| Wall clock (s) | `213` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Docs edit pass: cycle 1 of 3 by one subagent on the README and ADR-0041, with prose-check exit 0 (2026-12-11T23:10:38Z)
- Tests run: clean clone: 962 passed, 0 failed, 1 skipped, and the baseline check found no new failures (2026-12-11T23:12:11Z)
- Complete: P3 (2026-12-11T23:12:12Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-11T23:12:24Z` |
| End | `2026-12-11T23:17:33Z` |
| Wall clock | `5` |
| Wall clock (s) | `309` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 (2026-12-11T23:12:24Z)
- Complete: P4 (2026-12-11T23:12:24Z)

- P4 closed: 2026-12-11T23:17:33Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `18` |
| Total wall clock (s) | `1099` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 15s (run 48895877058, 2026-12-11T23:17:44Z)
- Merged: PR #29 (2026-12-11T23:17:33Z)

---
title: "Build Log - 0000028-tutorial-collaboration"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000028-tutorial-collaboration

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000028-tutorial-collaboration` |
| Pipeline start | `2026-12-11T22:36:36Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:36:36Z` |
| End | `2026-12-11T22:38:29Z` |
| Wall clock | `1` |
| Wall clock (s) | `113` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started in a clean clone, output in the scratchpad as baseline-0000028.txt (2026-12-11T22:36:44Z)
- Backlog: empty, nothing to pick up (2026-12-11T22:37:53Z)
- P0 exchange (steps): Q: which steps teach collaboration? / A: four steps in a Collaboration section before the finish. An intro, then share the canvas, see who is here, and read the history. [source: north star, roadmap row] (2026-12-11T22:37:53Z)
- P0 exchange (signals): Q: how does a step see a share or an open panel? / A: the page passes the panel a list of tutorial events and a count of people present. A check reads only the events since the step began. [source: agent] (2026-12-11T22:37:53Z)
- P0 exchange (storage): Q: do the events reach stored progress? / A: no. They live in page memory only, so the stored format stays version 2 with no change. [source: ADR-0038, ADR-0039] (2026-12-11T22:37:53Z)
- P0 exchange (non-owner): Q: what does a learner do who cannot invite? / A: the step text says only the owner invites, and Skip step stays available. [source: agent] (2026-12-11T22:37:53Z)
- P0 exchange (presence): Q: what counts as someone else here? / A: two or more persons in the presence list. An agent does not count. [source: ADR-0023] (2026-12-11T22:37:53Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. canvas-web M 3, e2e S 1. 4 of 14 points. [source: agent] (2026-12-11T22:37:53Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.19.0. New steps and no API or stored format change. [source: p0-start-version-bump] (2026-12-11T22:37:53Z)
- Scope Lock (first-run path): a learner at the technology step moves on to the Collaboration section. [source: agent] (2026-12-11T22:37:53Z)
- Scope Lock (error path): a failed invite leaves the share step open. A learner who is not the owner skips it. [source: agent] (2026-12-11T22:37:53Z)
- Scope Lock (cross-session continuity): a reload resumes at the saved step. Events from before the reload do not count. [source: agent] (2026-12-11T22:37:53Z)
- Scope Lock (happy path): the owner invites a person, sees them arrive in the presence list, and opens History. [source: agent] (2026-12-11T22:37:53Z)
- Run speed: standard (2026-12-11T22:38:29Z)
- Design confirmed: agent (2026-12-11T22:38:29Z)
- Complete: P0 (2026-12-11T22:38:29Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:38:33Z` |
| End | `2026-12-11T22:40:00Z` |
| Wall clock | `1` |
| Wall clock (s) | `87` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P1 (2026-12-11T22:40:00Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:40:00Z` |
| End | `2026-12-11T22:48:03Z` |
| Wall clock | `8` |
| Wall clock (s) | `483` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-11T22:40:17Z)
- Baseline: 943 passed, 1 skipped, 0 failed in the clean clone (2026-12-11T22:40:25Z)
- GREEN: U1 (2026-12-11T22:40:45Z)
- Done: U1 (code, inline, none, 2026-12-11T22:40:45Z)
- Tests run: REQ-001: src/canvas-web/test/tutorial.test.ts, 19 passed (2026-12-11T22:40:45Z)
- RED: U2 (2026-12-11T22:41:03Z)
- U2 note: the first AC-3 run expected step 18, but share-canvas is step 17. The test number was wrong, not the panel. (2026-12-11T22:41:28Z)
- GREEN: U2 (2026-12-11T22:41:28Z)
- Done: U2 (code, inline, none, 2026-12-11T22:41:28Z)
- Tests run: REQ-001: src/canvas-web/test/tutorial-panel.test.tsx and tutorial.test.ts, 27 passed (2026-12-11T22:41:28Z)
- RED: U3 (2026-12-11T22:41:57Z)
- GREEN: U3 (2026-12-11T22:42:32Z)
- Done: U3 (code, inline, none, 2026-12-11T22:42:32Z)
- Deviation: U3 also wrote the presence page test in tutorial-panel.test.tsx. The execution plan now lists it. (2026-12-11T22:42:32Z)
- Tests run: REQ-002, REQ-003, REQ-004: share-panel, history-panel, and tutorial-panel tests, 47 passed (2026-12-11T22:42:32Z)
- RED: U4 (2026-12-11T22:43:08Z)
- U4 note: the new spec ran RED against a mutation that asked for three people, then GREEN after the revert (2026-12-11T22:43:27Z)
- GREEN: U4 (2026-12-11T22:43:27Z)
- Done: U4 (code, inline, none, 2026-12-11T22:43:27Z)
- Tests run: REQ-002, REQ-003, REQ-004: src/e2e/tests/tutorial.spec.ts, 3 passed (2026-12-11T22:43:27Z)
- RED: U5 (2026-12-11T22:43:51Z)
- GREEN: U5 (2026-12-11T22:44:15Z)
- Done: U5 (content, inline, none, 2026-12-11T22:44:16Z)
- Tests run: full suite: 956 passed, 0 failed, 1 skipped (2026-12-11T22:48:03Z)
- Complete: P2 (2026-12-11T22:48:03Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:48:03Z` |
| End | `2026-12-11T22:53:10Z` |
| Wall clock | `5` |
| Wall clock (s) | `307` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Tests run: clean clone: 956 passed, 0 failed, 1 skipped, and the baseline check found no new failures (2026-12-11T22:53:10Z)
- Docs edit pass: cycle 1 of 3 by one subagent on ADR-0040 and three living docs, with prose-check exit 0. The agent then restored the dependency-graph update that the ship check needs. (2026-12-11T22:53:10Z)
- Complete: P3 (2026-12-11T22:53:10Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:53:21Z` |
| End | `2026-12-11T22:58:54Z` |
| Wall clock | `5` |
| Wall clock (s) | `333` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 (2026-12-11T22:53:21Z)
- Complete: P4 (2026-12-11T22:53:21Z)

- P4 closed: 2026-12-11T22:58:54Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `22` |
| Total wall clock (s) | `1338` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 16s (run 48893127701, 2026-12-11T22:59:06Z)
- Merged: PR #28 (2026-12-11T22:58:54Z)

---
title: "Build Log - 0000027-tutorial-eventstorming"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000027-tutorial-eventstorming

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000027-tutorial-eventstorming` |
| Pipeline start | `2026-12-11T22:17:09Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:17:09Z` |
| End | `2026-12-11T22:18:13Z` |
| Wall clock | `1` |
| Wall clock (s) | `64` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started a clean-clone run of pnpm install and pnpm test with PostgreSQL, output in the session scratchpad as baseline-0000027.txt (2026-12-11T22:17:15Z)
- Backlog: empty, nothing to pick up (2026-12-11T22:17:15Z)
- P0 exchange (steps): Q: which steps follow the first timeline move? / A: ten steps in eventstorming.com order. Big Picture: arrange the timeline, people and systems, hotspots. Process Modelling: the phase, commands, policies, read models. Software Design: the phase, aggregates. Then a technology note. [source: north star, eventstorming.com, ADR-0024] (2026-12-11T22:17:45Z)
- P0 exchange (timeline check): Q: how does a step see an arranged timeline? / A: at least two more domain events moved 50 canvas units or more since the step began. A sort order cannot show intent. [source: agent] (2026-12-11T22:17:45Z)
- P0 exchange (note check): Q: how does a step see a technology note with no text in the snapshot? / A: the snapshot gains a note flag, true when the sticky holds a note. The flag keeps ADR-0038, because no text reaches storage. [source: ADR-0038] (2026-12-11T22:17:45Z)
- P0 exchange (saved step): Q: what happens to saved progress when steps join the list? / A: progress version 2 stores the step id. A version 1 index maps through the six ids of 0000026. An unknown id loads as no progress. [source: agent] (2026-12-11T22:17:45Z)
- P0 exchange (sections): Q: how does a learner see where they are in a long tutorial? / A: each step names its section, Big Picture, Process Modelling, Software Design, or Technology, and the panel shows it above the step count. [source: agent] (2026-12-11T22:17:45Z)
- P0 exchange (collaborators): Q: how does the browser test show group work? / A: a second browser adds the hotspot, and the learner's step completes. [source: north star quality bar] (2026-12-11T22:17:45Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. canvas-web M 3, e2e S 1. 4 of 14 points. [source: agent] (2026-12-11T22:17:45Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.18.0. New steps and a stored format version, and no API change. [source: p0-start-version-bump] (2026-12-11T22:17:45Z)
- Scope Lock (first-run path): a new learner sees step 1 of 16 with the Big Picture section. [source: agent] (2026-12-11T22:17:45Z)
- Scope Lock (error path): saved progress from 0000026 at finish maps to the finish step. A stored unknown step id loads as no progress. [source: agent] (2026-12-11T22:17:45Z)
- Scope Lock (cross-session continuity): a reload resumes at the saved step id with its start snapshot. [source: agent] (2026-12-11T22:17:45Z)
Scope Lock complete. All four scenario paths captured.
- Scope Lock (happy path): a learner arranges the events and adds people, systems, and hotspots. They add commands, policies, read models, an aggregate, and a note. [source: agent] (2026-12-11T22:17:49Z)
- Run speed: standard (2026-12-11T22:18:13Z)
- Design confirmed: agent (2026-12-11T22:18:13Z)
- Complete: P0 (2026-12-11T22:18:13Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:18:14Z` |
| End | `2026-12-11T22:19:41Z` |
| Wall clock | `1` |
| Wall clock (s) | `87` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Complete: P1 (2026-12-11T22:19:41Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:19:44Z` |
| End | `2026-12-11T22:26:43Z` |
| Wall clock | `6` |
| Wall clock (s) | `419` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-11T22:20:06Z)
- GREEN: U1 (2026-12-11T22:20:35Z)
- Done: U1 (code, inline, none, 2026-12-11T22:20:35Z)
- Tests run: REQ-001, REQ-002, REQ-003: src/canvas-web/test/tutorial.test.ts (2026-12-11T22:20:35Z)
- Baseline: clean clone passed 931 and skipped 1, with no failure (2026-12-11T22:20:39Z)
- RED: U2 (2026-12-11T22:20:52Z)
- GREEN: U2 (2026-12-11T22:21:08Z)
- Done: U2 (code, inline, none, 2026-12-11T22:21:08Z)
- Tests run: REQ-004: src/canvas-web/test/tutorial-progress.test.ts (2026-12-11T22:21:08Z)
- RED: U3 (2026-12-11T22:21:20Z)
- GREEN: U3 (2026-12-11T22:21:47Z)
- Done: U3 (code, inline, none, 2026-12-11T22:21:48Z)
- Tests run: REQ-002: src/canvas-web/test, 29 files, 251 passed (2026-12-11T22:21:48Z)
- RED: U4 (2026-12-11T22:22:14Z)
- U4 note: the new spec ran RED against a mutation that asked for two hotspots, then GREEN after the revert (2026-12-11T22:22:28Z)
- GREEN: U4 (2026-12-11T22:22:28Z)
- Done: U4 (code, inline, none, 2026-12-11T22:22:28Z)
- Tests run: REQ-001: src/e2e/tests/tutorial.spec.ts, 2 passed (2026-12-11T22:22:28Z)
- RED: U5 (2026-12-11T22:22:47Z)
- GREEN: U5 (2026-12-11T22:23:07Z)
- Done: U5 (content, inline, none, 2026-12-11T22:23:07Z)
- Tests run: full suite: 943 passed, 0 failed, 1 skipped (2026-12-11T22:26:43Z)
- Complete: P2 (2026-12-11T22:26:43Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:26:46Z` |
| End | `2026-12-11T22:30:46Z` |
| Wall clock | `4` |
| Wall clock (s) | `240` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Tests run: clean clone: 943 passed, 0 failed, 1 skipped, and the baseline check found no new failures (2026-12-11T22:30:28Z)
- Docs edit pass: cycle 1 of 3 on the README, ADR-0039, and three living docs, with prose-check exit 0 (2026-12-11T22:30:28Z)
- Complete: P3 (2026-12-11T22:30:46Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:30:52Z` |
| End | `2026-12-11T22:36:16Z` |
| Wall clock | `5` |
| Wall clock (s) | `324` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 0 (2026-12-11T22:31:03Z)
- Complete: P4 (2026-12-11T22:31:03Z)

- P4 closed: 2026-12-11T22:36:16Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `19` |
| Total wall clock (s) | `1147` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `0` |
| Phases skipped | `none` |
- CI duration: 22s (run 48889813323, 2026-12-11T22:36:27Z)
- Merged: PR #27 (2026-12-11T22:36:16Z)

---
title: "Build Log - 0000026-tutorial-engine"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000026-tutorial-engine

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000026-tutorial-engine` |
| Pipeline start | `2026-12-11T21:53:00Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `standard` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2026-12-11T21:53:00Z` |
| End | `2026-12-11T21:55:17Z` |
| Wall clock | `2` |
| Wall clock (s) | `137` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
Baseline started: 2026-12-11T21:53:14Z, output /tmp/claude-0/s/332378928740/scratchpad/baseline.txt (clean clone, `pnpm test`).
- Baseline: the first clean-clone run failed with `vitest: not found`, because the clone had no install. A rerun with `pnpm install` and a test PostgreSQL started (2026-12-11T21:54:40Z)
- Backlog: empty, nothing to pick up (2026-12-11T21:54:40Z)
- P0 exchange (problem): Q: who learns what? / A: a person new to EventStorming or to this app learns to run a Big Picture session by doing each step on a real canvas. This row ships the engine and the chaotic exploration steps. Rows 24 to 26 add steps. [source: north star, ADR-0037] (2026-12-11T21:54:40Z)
- P0 exchange (step checks): Q: how does a step detect completion? / A: each step is data with a check over a canvas snapshot of stickies and phase. A step compares the canvas with its own start snapshot, so a canvas with earlier stickies still teaches. [source: agent] (2026-12-11T21:54:40Z)
- P0 exchange (progress store): Q: where does progress live? / A: in browser localStorage per signed-in subject and canvas. It holds the step index and the start snapshot of ids and positions, never text. The Yjs document stays unchanged, so ADR-0024 holds and no migration runs. Sign-out clears it. [source: agent, ADR-0017, ADR-0024] (2026-12-11T21:54:40Z)
- P0 exchange (collaborators): Q: does work by another collaborator count? / A: yes. The checks read the shared canvas, so a group session advances together, agents included. [source: north star quality bar] (2026-12-11T21:54:40Z)
- P0 exchange (viewer): Q: what does a viewer see? / A: the panel reads the steps but says the viewer cannot edit this canvas, and links to a new canvas. [source: ADR-0014] (2026-12-11T21:54:40Z)
- P0 exchange (advance): Q: auto-advance or Next? / A: a done step shows "Step complete" as text and enables Next. The person keeps control, and a live region announces it. [source: WCAG 2.2 AA, ADR-0025] (2026-12-11T21:54:40Z)
- P0 exchange (size): Q: does the row fit one release? / A: yes. canvas-web L 4, e2e S 1. 5 of 14 points. [source: agent] (2026-12-11T21:54:40Z)
- P0 exchange (version): Q: version bump? / A: minor, 0.17.0. A new panel, and no API change. [source: p0-start-version-bump] (2026-12-11T21:54:40Z)
- Scope Lock (happy path): a person opens Tutorial on a new canvas and adds five domain events. They move one and reach the finish step. [source: agent] (2026-12-11T21:54:40Z)
- Scope Lock (first-run path): on a canvas with no progress, the panel opens at the welcome step with step 1 of 6. [source: agent] (2026-12-11T21:54:40Z)
- Scope Lock (error path): a viewer opens the tutorial and the panel explains that the steps need edit rights and links to a new canvas. A browser with no localStorage runs the tutorial without saved progress. [source: agent] (2026-12-11T21:54:40Z)
- Scope Lock (cross-session continuity): a reload resumes at the saved step with its start snapshot. Sign-out clears the progress. [source: agent] (2026-12-11T21:54:40Z)
Scope Lock complete. All four scenario paths captured.
- Run speed: standard (2026-12-11T21:55:14Z)
- Design confirmed: agent (2026-12-11T21:55:14Z)
- Complete: P0 (2026-12-11T21:55:17Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2026-12-11T21:55:17Z` |
| End | `2026-12-11T21:57:23Z` |
| Wall clock | `2` |
| Wall clock (s) | `126` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: clean clone passed 916 and skipped 1, with no failure (2026-12-11T21:57:23Z) (2026-12-11T21:57:23Z)
- Complete: P1 (2026-12-11T21:57:23Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2026-12-11T21:57:25Z` |
| End | `2026-12-11T22:06:48Z` |
| Wall clock | `9` |
| Wall clock (s) | `563` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (2026-12-11T21:57:54Z)
- GREEN: U1 (2026-12-11T21:58:15Z)
- Done: U1 (code, inline, none, 2026-12-11T21:58:15Z)
- Tests run: REQ-001, REQ-002: src/canvas-web/test/tutorial.test.ts (2026-12-11T21:58:15Z) (2026-12-11T21:58:15Z)
- RED: U2 (2026-12-11T21:58:31Z)
- GREEN: U2 (2026-12-11T21:58:55Z)
- Done: U2 (code, inline, none, 2026-12-11T21:58:55Z)
- Tests run: REQ-004: src/canvas-web/test/tutorial-progress.test.ts (2026-12-11T21:58:55Z) (2026-12-11T21:58:55Z)
- RED: U3 (2026-12-11T21:59:30Z)
- GREEN: U3 (2026-12-11T22:00:32Z)
- Done: U3 (code, inline, none, 2026-12-11T22:00:32Z)
- Tests run: REQ-003: src/canvas-web/test (all 29 files, for the CanvasPage header change) (2026-12-11T22:00:32Z) (2026-12-11T22:00:32Z)
- Rework: REQ-003 (U3): a second polite live region broke keyboard-move.test.tsx, so the panel now writes to the page live region (2026-12-11T22:01:03Z) (2026-12-11T22:01:03Z)
- Tests run: REQ-003: src/canvas-web/test, 29 files, 239 passed (2026-12-11T22:01:03Z) (2026-12-11T22:01:03Z)
- RED: U4 (2026-12-11T22:02:00Z)
- U4 note: the spec passed at first run, because U3 shipped the panel. A mutation of the move distance to 5000 made it fail, which the RED marker records. (2026-12-11T22:02:12Z)
- GREEN: U4 (2026-12-11T22:02:12Z)
- Done: U4 (code, inline, none, 2026-12-11T22:02:12Z)
- Tests run: REQ-003: src/e2e/tests/tutorial.spec.ts (2026-12-11T22:02:12Z)
- RED: U5 (2026-12-11T22:02:20Z)
- GREEN: U5 (2026-12-11T22:03:19Z)
- Done: U5 (content, inline, none, 2026-12-11T22:03:19Z)
- Tests run: full suite: 931 passed, 0 failed, 1 skipped (2026-12-11T22:06:48Z)
- Complete: P2 (2026-12-11T22:06:48Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:06:50Z` |
| End | `2026-12-11T22:11:00Z` |
| Wall clock | `4` |
| Wall clock (s) | `250` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Clean clone: 931 passed, 1 skipped, 0 failed. Baseline check: no new failing suite (2026-12-11T22:11:00Z)
- Docs edit pass: 1 cycle by a fresh-context subagent, 7 edits, then 1 inline fix for the 500-word limit. prose-check exit 0 (2026-12-11T22:11:00Z)
- Complete: P3 (2026-12-11T22:11:00Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2026-12-11T22:11:05Z` |
| End | `2026-12-11T22:16:33Z` |
| Wall clock | `5` |
| Wall clock (s) | `328` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1 (2026-12-11T22:11:17Z)
- Complete: P4 (2026-12-11T22:11:17Z)

- P4 closed: 2026-12-11T22:16:33Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `23` |
| Total wall clock (s) | `1413` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 16s (run 48886671758, 2026-12-11T22:16:59Z)
- Merged: PR #26 (2026-12-11T22:16:33Z)

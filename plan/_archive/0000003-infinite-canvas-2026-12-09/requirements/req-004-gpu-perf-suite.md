---
title: "Requirement: REQ-004 - GPU performance suite"
summary: "One command seeds 2,000 stickies, drives pan and zoom on a real GPU, and writes a frame-rate report."
status: "active"
version: "0.3.0"
---
# Requirement: REQ-004 - GPU performance suite

**Feature:** 0000003-infinite-canvas
**Source:** US-004
**Priority:** must-have

## User Story

As a maintainer, I run one command on a MacBook for a frame-rate report, so that I know 60 fps holds.

## Functional Requirements
- The seed script `src/e2e/perf/seed.ts` exports `seedCanvas({ url, canvasId, count, columns })`.
- The seed script connects as a Hocuspocus provider and writes `count` stickies with `addSticky` from `@event-storming/board-model` in one Yjs transaction.
- The seed script cycles through all 8 kinds with realistic text and lays the stickies out in `columns` columns at 240 by 200 spacing.
- The seed script waits for the server to acknowledge, then disconnects.
- The e2e package gains `@hocuspocus/provider`, `yjs`, and `@event-storming/board-model` as dependencies at workspace versions.
- The shared module `src/e2e/perf/scenario.ts` opens `/c/{id}?perf=1`, then waits for "Connected" and for 2,000 stickies.
- The scenario drives real input with Playwright in 3 phases.
- Phase 1 is a 4 s pan with the mouse wheel at 100%. Phase 2 is a zoom sweep with Ctrl+wheel from 100% to 10% and back. Phase 3 is a 4 s pan at 25%.
- The scenario collects rAF frame intervals and the `canvas-render` performance measures from REQ-003 for each phase.
- The scenario reads the WebGL renderer string through `WEBGL_debug_renderer_info`.
- The command `pnpm perf:gpu` runs from the repo root and uses the Playwright config `src/e2e/perf/gpu.config.ts`.
- The config runs headed Chromium with `--ignore-gpu-blocklist` and `--enable-gpu-rasterization`. It adds `--use-angle=metal` on macOS and keeps the default ANGLE elsewhere.
- The suite seeds 2,000 stickies.
- The run writes `src/e2e/perf-report/gpu-report.json` and `gpu-report.md` there. Git ignores the `perf-report` folder.
- Each report holds the renderer string and, per phase, the mean fps, the median and p95 frame interval, and the median and p95 render time. Each report ends with a pass or fail line.
- A phase passes with a mean of 58 fps or more and a p95 frame interval of 20 ms or less. The run passes when all phases pass. The command exits non-zero on fail.
- A software renderer such as SwiftShader makes the report say "software renderer: result not valid for the GPU target". The command then fails.
- The suite stays out of `pnpm test:e2e` because it has its own config.
- The agent cannot run the suite on a MacBook in this session. P3 marks AC-3 as not-verifiable.

## Acceptance Criteria
- [ ] AC-1: Seed script writes 2,000 stickies
  - Given an empty canvas "perf-seed-test" on a running sync server
  - When `seedCanvas({ url, canvasId: "perf-seed-test", count: 2000, columns: 50 })` resolves
  - Then a second client on that canvas lists 2,000 stickies
  - And the stickies cover all 8 kinds with 250 of each
- [ ] AC-2: One command writes the report
  - Given a machine with Chromium and a running sync server
  - When the maintainer runs `pnpm perf:gpu` from the repo root
  - Then `gpu-report.json` and `gpu-report.md` exist in `src/e2e/perf-report`
  - And each file holds the renderer string and a pass or fail line
  - And each file lists, for all 3 phases, the mean fps, the median and p95 frame interval, and the median and p95 render time
  - And the command exits non-zero on fail or on a software renderer
- [ ] AC-3: MacBook holds 60 fps
  - Given a MacBook with a GPU, a canvas of 2,000 stickies, and a renderer string that names no software renderer
  - When the maintainer runs `pnpm perf:gpu`
  - Then every phase shows a mean of 58 fps or more
  - And every phase shows a p95 frame interval of 20 ms or less

## Dependencies
- REQ-003

## Input Validation

- [ ] Input source: the `seedCanvas` options `count`, `columns`, `canvasId`, and `url`
- [ ] Allowed character pattern: `canvasId` matches `^[a-z0-9-]{1,64}$`, `count` is an integer from 1 to 10,000, and `columns` is an integer from 1 to 200
- [ ] maximum length: 64 characters for `canvasId`, and the script rejects longer values
- [ ] Failure behaviour: throw an error that names the invalid option and write nothing to the canvas
- [ ] Logging policy: log the sanitised option values only after validation passes

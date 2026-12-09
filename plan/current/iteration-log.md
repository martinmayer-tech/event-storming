---
title: "Iteration Log - 0000001-walking-skeleton"
summary: "Execution log for the agent session."
status: "active"
version: "0.1.0"
---
# Iteration Log - 0000001-walking-skeleton

> **Audience:** The ship phase's build assessment (P4) and post-run technical review. This is NOT the PR changelog. The PR changelog, written at the start of ship, is the audit trail for PR reviewers.

**Skill:** ravintio-implement
**Date:** 2026-12-09T01:57:00Z
**Wave:** none

## Iteration Steps Completed

| Phase | Status | Gate Result | Notes |
|-------|--------|-------------|-------|
| P0 - Discovery | pass | Design confirmed: yes | 10 self-check exchanges, no human rounds |
| P1 - Plan | pass | All artifacts produced: yes | 3 ADRs (0002 to 0004), plus roadmap ADR 0001 |
| P2 - Implement | pass | Implementation complete: yes | 1 deviation: build target set to local |
| P3 - Validate and Accept | pass | Accepted: yes | 0 self-correction cycles. 1 security fix: loopback-only ports. |
| P4 - Ship | pending | Archived and PR raised: pending | |

## Requirement Changes During Run

| Change | Phase Active | Classification | Action Taken |
|--------|-------------|----------------|-------------|
| Build target moved from `docker` to `local`. Docker Compose stays the run target, and CI builds its images. | 2 | cosmetic | ADR-0004 gained a Revision section. Design updated. No unit re-ran. |

## Self-Correct Log

- REQ-001: two refactor cycles. The first replaced a field-by-field map copy with `Object.entries` and `toJSON`. The second removed a redundant transaction. The suite passed after each.
- REQ-002: one refactor cycle. A shared constant replaced a duplicated id length, and shutdown runs once. The suite passed.
- REQ-003: one refactor cycle. The scene reuses nodes by sticky id and no longer rebuilds every node per update. The suite passed.
- REQ-004: RED came from a negative control against an unreachable sync server. The spec failed on status "Disconnected". REQ-002 and REQ-003 already existed, so the spec passed on its first real run.
- Unit U6: Docker Hub returned HTTP 429. Local image builds pulled base images from `mirror.gcr.io` and took the session proxy CA as a build secret. The committed Dockerfiles stay unchanged. `docker compose build` and `up --wait` passed.

## Quirks

| Component | Quirk |
|-----------|-------|
| sync-server | `onRequest` answers `/health`, then throws `null`, so Hocuspocus skips its default response |
| sync-server | `onConnect` throws an object with no `message`, so Hocuspocus denies the document with no stack trace |
| sync-server | `stopOnSignals: false`, so `src/main.ts` owns `SIGINT` and `SIGTERM` |
| canvas-web | When PixiJS fails to start, the scene stays empty and the DOM list remains |
| canvas-web | The main chunk holds over 500 kB because of `pixi.js` |
| canvas-web | The form adds a sticky with empty text |
| canvas-web | Two clients that add at the same moment can place stickies in one grid cell |

Each quirk lives in `src/{component-id}/docs/quirks.md` and in `quality.quirks` of its `component.yml`.

## Recommended Improvements

- `sync-server` lists `@event-storming/board-model` as a runtime dependency, but only its tests import it. Consider moving it to `devDependencies`.
- ADR-0002, ADR-0003, and ADR-0004 still read `status: "proposed"`, while the code follows them. Ship should set them to accepted.
- The `contract-endpoint` type enum allows only `http`, `grpc`, `event`, and `queue`. The `board-model` manifest uses `event` for in-process calls.
- No test sends a message over the 1 MiB cap, and no test checks the `connected` and `disconnected` log lines.
- No unit test asserts what PixiJS draws. Only the end-to-end suite covers `connectCanvas` and the routes.
- The server accepts any document content. Server-side checks on sticky shape belong in a later feature.
- Split `pixi.js` into its own chunk with the performance work in roadmap row 3.

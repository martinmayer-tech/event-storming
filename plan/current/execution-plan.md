# Execution Plan - Progress on large canvases

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000036-tutorial-progress-snapshot-size
**Version:** 0.23.2
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-trimmed-server-record.md](requirements/req-001-trimmed-server-record.md) | A record over 256 KiB reaches the server trimmed and flagged |
| [req-002-fresh-start-on-resume.md](requirements/req-002-fresh-start-on-resume.md) | A trimmed start keeps the browser start, or takes a fresh one on open |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Reliability | Progress PUTs refused for size on a canvas of 10,000 stickies | 0 | REQ-001 AC-1 test at 3,000 and a live run |
| NFR-002 | Correctness | Steps completed by stickies that existed before a resume | 0 | REQ-002 AC-2 test |

## API Summary

No route change. The record gains an optional `start.trimmed` field, which the server stores as sent.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| PUT | `/api/v1/canvases/{canvasId}/tutorial-progress` | Body may carry `start.trimmed: true` with no start stickies | 0000036-tutorial-progress-snapshot-size |

## Data Model Summary

No schema change. The `record` JSON may hold the flag.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial progress record | sync-server | `start.trimmed` (optional) | one per person and canvas |

## Component Interactions

```mermaid
flowchart LR
  Save[panel save] --> Writer[synced writer]
  Writer -->|under 256 KiB| Full[full record]
  Writer -->|over 256 KiB| Trim[trimmed record]
  Full --> Server[(tutorial_progress)]
  Trim --> Server
  Server --> Pull[pull at page start]
  Pull --> Panel[panel opens: fresh start if trimmed]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change: `src/canvas-web/src/tutorialProgress.ts` writer, parse, and pull | `src/canvas-web/test/tutorial-progress-sync.test.ts`, `src/canvas-web/test/tutorial-progress.test.ts` | U1 |
| Behaviour change: `src/canvas-web/src/TutorialPanel.tsx` open | `src/canvas-web/test/tutorial-panel.test.tsx` | U2 |
| Output change: `src/canvas-web/docs/` | none found in the test folders | U3 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `868982f`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/tutorialProgress.ts` | 868982f | U1 |
| `src/canvas-web/test/tutorial-progress-sync.test.ts` | 868982f | U1 |
| `src/canvas-web/src/TutorialPanel.tsx` | d02037c | U2 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | d02037c | U2 |
| `src/canvas-web/component.yml` | 868982f | U3 |
| `src/canvas-web/docs/test-coverage.md` | 868982f | U3 |
| `docs/decisions-index.md` | 868982f | U3 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Trimmed record and pull merge (canvas-web, REQ-001, REQ-002 AC-1)

- The writer trims a record over 262,144 bytes. `parseProgressRecord` reads the flag. The pull keeps the browser start for the same step.

### U2 - Fresh start on open (canvas-web, REQ-002 AC-2)

- The panel replaces a trimmed start with a snapshot when it opens, and saves.

### U3 - Living docs

- The canvas-web manifest and coverage, and `docs/decisions-index.md`.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/tutorialProgress.ts`, `src/canvas-web/test/tutorial-progress-sync.test.ts` | 1 | U2 reads the `startTrimmed` field U1 adds | none |
| U2 | U1 | `src/canvas-web/src/TutorialPanel.tsx`, `src/canvas-web/test/tutorial-panel.test.tsx` | 2 | Needs the U1 field | none |
| U3 | U2 | `src/canvas-web/component.yml`, `src/canvas-web/docs/test-coverage.md`, `docs/decisions-index.md` (living docs unit) | 3 | Describes U1 and U2 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A page from before this release never pulls a trimmed record. See A-001 in the risk register.

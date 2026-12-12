# Execution Plan - Tutorial actions survive a reload

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000031-tutorial-reload-events
**Version:** 0.22.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-saved-step-actions.md](requirements/req-001-saved-step-actions.md) | Progress saves the event names of the current step and the heard state |
| [req-002-older-records.md](requirements/req-002-older-records.md) | Version 1 and 2 records load with no events and heard false |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Size | Event names in a stored record | at most 3, one of each | REQ-002 AC-3 unit test |
| NFR-002 | Performance | Time from opening the panel after a reload to "Step complete" | under 1 s | REQ-001 AC-3 Playwright test |
| NFR-003 | Cost | Saves while the step actions stay the same | 0 extra saves | REQ-001 AC-2 unit test |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000031-tutorial-reload-events |

## Data Model Summary

localStorage progress moves to version 3. No table or Yjs change.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial progress, localStorage | canvas-web | `version` 3, `stepId`, `start`, `events`, `heard` | One per subject and canvas, cleared on sign-out |

## Component Interactions

```mermaid
flowchart LR
  Page[CanvasPage] -- "events, heard" --> Panel[TutorialPanel]
  Panel -- "save on new name or heard" --> Store[tutorialProgress.ts]
  Store -- "load: stepId, start, events, heard" --> Panel
  Panel -- "activity" --> Engine[tutorial.ts]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `TutorialProgress` gains `events` and `heard` | `src/canvas-web/test/tutorial-progress.test.ts:44` builds `PROGRESS`. `:120` to `:150` compare loaded values. `src/canvas-web/test/tutorial-panel.test.tsx:166`, `:192`, `:205`, `:216`, `:262`, and `:277` build progress literals. `src/canvas-web/test/history-panel.test.tsx:293` builds one too (found in P2). | U1, U2 |
| Schema change: stored version 2 becomes version 3 | `src/canvas-web/test/tutorial-progress.test.ts:128` expects `version: 2` on save | U1 |
| Output change: the history step survives a reload | `src/e2e/tests/tutorial.spec.ts` gains a reload check. `:111` already reloads in the 0000026 test, which stays valid. | U3 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders | U4 |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none. The units extend the existing test files. | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `7c201f5`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/tutorialProgress.ts` | aa848d0 | U1 |
| `src/canvas-web/test/tutorial-progress.test.ts` | aa848d0 | U1 |
| `src/canvas-web/src/TutorialPanel.tsx` | 7c201f5 | U2 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | 7c201f5 | U2 |
| `src/e2e/tests/tutorial.spec.ts` | 7c201f5 | U3 |
| `README.md` | 7c201f5 | U4 |
| `src/canvas-web/component.yml` | 7c201f5 | U4 |
| `src/canvas-web/docs/interface-contract.md` | 7c201f5 | U4 |
| `src/canvas-web/docs/test-coverage.md` | 7c201f5 | U4 |
| `src/canvas-web/docs/data-contract.md` | aa848d0 | U4 |
| `src/e2e/component.yml` | 7c201f5 | U4 |
| `src/e2e/docs/test-coverage.md` | 7c201f5 | U4 |
| `docs/decisions-index.md` | 7c201f5 | U4 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Progress version 3 (canvas-web, REQ-001 AC-1, REQ-002 AC-1 to AC-3)

- `src/tutorialProgress.ts` writes version 3 with `events` and `heard`, and reads versions 1 to 3.
- `test/tutorial-progress.test.ts` covers the round trip, the older records, and the bad values.

### U2 - Panel merge and save (canvas-web, REQ-001 AC-2)

- `src/TutorialPanel.tsx` merges stored and page actions, saves on a new name or heard, and resets `events` on a step change.
- `test/tutorial-panel.test.tsx` covers the restore, the save count, and the step change.

### U3 - Browser test (e2e, REQ-001 AC-3)

- `tutorial.spec.ts` opens **History** at the history step, reloads, and finds the step complete.

### U4 - Living docs

- `README.md`, the canvas-web manifest, contracts, and data contract, the e2e manifest and coverage, and `docs/decisions-index.md`.
- `product.yml` moves to 0.22.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/tutorialProgress.ts`, `src/canvas-web/test/tutorial-progress.test.ts` | 1 | U2 reads the new record type | none |
| U2 | U1 | `src/canvas-web/src/TutorialPanel.tsx`, `src/canvas-web/test/tutorial-panel.test.tsx`, `src/canvas-web/test/history-panel.test.tsx` | 2 | Needs the U1 record type | none |
| U3 | U2 | `src/e2e/tests/tutorial.spec.ts` | 3 | none | port:1234, port:5173, port:8080 |
| U4 | U2 | `README.md`, `docs/decisions-index.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/canvas-web/docs/data-contract.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 3 | none | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- No check counts repeats of one event. See A-001 in the risk register.

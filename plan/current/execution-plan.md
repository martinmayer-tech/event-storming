# Execution Plan - EventStorming session tutorial

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000027-tutorial-eventstorming
**Version:** 0.18.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-big-picture-steps.md](requirements/req-001-big-picture-steps.md) | Arrange the timeline, people and systems, and hotspots |
| [req-002-process-design-steps.md](requirements/req-002-process-design-steps.md) | Process Modelling and Software Design steps with sections |
| [req-003-technology-note-step.md](requirements/req-003-technology-note-step.md) | A note flag in the snapshot and a technology note step |
| [req-004-stable-progress.md](requirements/req-004-stable-progress.md) | Progress version 2 by step id, with the version 1 map |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Every step check over 2,000 stickies | under 10 ms on average over 100 runs | `tutorial.test.ts` 0000026 AC-3, which loops over every checked step |
| NFR-002 | Performance | Time from a peer's hotspot to "Step complete" | under 1 s | REQ-001 AC-3 Playwright test |
| NFR-003 | Privacy | Note text in tutorial storage | 0 | REQ-003 AC-1 unit test |
| NFR-004 | Accessibility | Serious or critical axe-core issues with the panel open at a new step | 0 | REQ-001 AC-3 Playwright test with axe-core |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000027-tutorial-eventstorming |

## Data Model Summary

No table or Yjs change. The localStorage entry moves to version 2.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial progress, localStorage | canvas-web | `{ version: 2, stepId, start }`, each start sticky with `note` | One entry per subject and canvas, as ADR-0038 sets |

## Component Interactions

```mermaid
flowchart LR
  Doc[Yjs document] -- "stickies, notes as flags, phase" --> Engine[tutorial.ts]
  Engine -- "step and section" --> Panel[TutorialPanel]
  Panel -- "stepId and start" --> Store[tutorialProgress.ts]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change: 16 steps, not 6 | `src/canvas-web/test/tutorial-panel.test.tsx:73`, `:94`, `:105`, `:130`, `:132`, `:134`, `:146`, `:151`, and `:163` read "of 6". `src/canvas-web/test/tutorial.test.ts:92` lists the six ids. `src/e2e/tests/tutorial.spec.ts` reads "of 6" and finishes at step 6. | U1, U2, U3 |
| Public interface change: `TutorialProgress` holds `stepId` | `src/canvas-web/test/tutorial-progress.test.ts` saves `step: 3`. `tutorial-panel.test.tsx` builds `{ step: 3 }`. | U2 |
| Public interface change: `SnapshotSticky` gains `note` | `src/canvas-web/test/tutorial.test.ts` AC-1 compares exact sticky objects. `tutorial-progress.test.ts` builds a start sticky. | U1, U2 |
| Output change: the panel shows a section | none found. No test reads the line above the step count. | U3 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders | U5 |
| Schema change | none | none |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none. The units extend the existing tutorial test files. | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `bc7de23`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/tutorial.ts` | bc7de23 | U1 |
| `src/canvas-web/test/tutorial.test.ts` | bc7de23 | U1 |
| `src/canvas-web/src/tutorialProgress.ts` | bc7de23 | U2 |
| `src/canvas-web/test/tutorial-progress.test.ts` | bc7de23 | U2 |
| `src/canvas-web/src/TutorialPanel.tsx` | bc7de23 | U3 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | bc7de23 | U3 |
| `src/e2e/tests/tutorial.spec.ts` | bc7de23 | U4 |
| `README.md` | bc7de23 | U5 |
| `src/canvas-web/component.yml` | bc7de23 | U5 |
| `src/canvas-web/docs/data-contract.md` | bc7de23 | U5 |
| `src/canvas-web/docs/interface-contract.md` | bc7de23 | U5 |
| `src/canvas-web/docs/test-coverage.md` | bc7de23 | U5 |
| `src/e2e/component.yml` | bc7de23 | U5 |
| `src/e2e/docs/test-coverage.md` | bc7de23 | U5 |
| `docs/decisions-index.md` | bc7de23 | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Steps and note flag (canvas-web, REQ-001 AC-1 and AC-2, REQ-002 AC-1 to AC-3, REQ-003)

- `src/tutorial.ts` adds `section`, `note`, `movedStickies`, `notedStickies`, and the ten steps.
- `test/tutorial.test.ts` covers each criterion and updates the 0000026 tests for the new order and the note field.

### U2 - Progress version 2 (canvas-web, REQ-004)

- `src/tutorialProgress.ts` stores `stepId` and maps version 1.
- `test/tutorial-progress.test.ts` covers AC-1 to AC-3.

### U3 - Panel (canvas-web, REQ-002 section line)

- `src/TutorialPanel.tsx` keeps the step id and shows the section.
- `test/tutorial-panel.test.tsx` moves to 16 steps and the step id, and reads the section.

### U4 - Browser test (e2e, REQ-001 AC-3)

- `tutorial.spec.ts` moves to 16 steps. A second test skips to `hotspots`, and the peer's hotspot completes the step. axe-core runs with the panel open.

### U5 - Living docs

- `README.md`, the canvas-web manifest and contracts, the e2e manifest and coverage, and `docs/decisions-index.md`.
- `product.yml` moves to 0.18.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/tutorial.ts`, `src/canvas-web/test/tutorial.test.ts` | 1 | U2 and U3 import its types | none |
| U2 | U1 | `src/canvas-web/src/tutorialProgress.ts`, `src/canvas-web/test/tutorial-progress.test.ts` | 2 | Needs the U1 step ids | none |
| U3 | U2 | `src/canvas-web/src/TutorialPanel.tsx`, `src/canvas-web/test/tutorial-panel.test.tsx` | 3 | Needs the U2 progress shape | none |
| U4 | U3 | `src/e2e/tests/tutorial.spec.ts` | 4 | none | port:1234, port:5173, port:8080 |
| U5 | U3 | `README.md`, `docs/decisions-index.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/data-contract.md`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 4 | none | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Two moved domain events show an arranged timeline | A later row tightens the check |
| A-002 | Version 1 progress exists only from 0000026 | An unknown index loads as no progress |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

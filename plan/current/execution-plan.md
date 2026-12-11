# Execution Plan - Tutorial engine and first steps

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000026-tutorial-engine
**Version:** 0.17.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-tutorial-engine.md](requirements/req-001-tutorial-engine.md) | Pure step checks over canvas snapshots with no text |
| [req-002-chaotic-exploration-steps.md](requirements/req-002-chaotic-exploration-steps.md) | Six steps from welcome to the first timeline move |
| [req-003-tutorial-panel.md](requirements/req-003-tutorial-panel.md) | A **Tutorial** button and panel with text states and a live region |
| [req-004-saved-progress.md](requirements/req-004-saved-progress.md) | Progress in localStorage per subject and canvas, cleared at sign-out |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | One step check over 2,000 stickies | under 10 ms on average over 100 runs | REQ-001 AC-3 unit test |
| NFR-002 | Performance | Time from the canvas change to "Step complete" | under 1 s | REQ-003 AC-3 Playwright test with a 1 s expect timeout |
| NFR-003 | Accessibility | Serious or critical axe-core issues with the panel open | 0 | REQ-003 AC-3 Playwright test with axe-core |
| NFR-004 | Privacy | Sticky text in tutorial storage | 0 | REQ-001 AC-1 and REQ-004 AC-1 unit tests |
| NFR-005 | Compatibility | Existing suites and the Performance gate | unchanged | The full suite and CI |

## API Summary

No API change. The tutorial adds no route, push, or MCP tool.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000026-tutorial-engine |

## Data Model Summary

No table or Yjs change. `src/canvas-web/docs/data-contract.md` gains the localStorage entry.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial progress, localStorage | canvas-web | key `event-storming:tutorial:{subject}:{canvasId}`, value `{ version, step, start }` | One entry per subject and canvas. Sign-out removes every entry. |

## Component Interactions

```mermaid
flowchart LR
  Doc[Yjs document] -- "stickies and phase" --> Engine[tutorial.ts]
  Engine -- "step state" --> Panel[TutorialPanel]
  Panel -- "save and load" --> Store[tutorialProgress.ts]
  Store -- "JSON" --> LS[localStorage]
  Main[main.tsx sign-out] -- "clear all" --> Store
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `CanvasPage` gains an optional `tutorialProgress` prop | none found. Each test that renders `CanvasPage` omits the prop, and the page then keeps progress in memory. | U3 |
| Output change: the header gains a **Tutorial** button | `src/canvas-web/test/presence-list.test.tsx:172` reads the toolbar actors, not its buttons. No test counts header buttons. | U3 |
| Output change: sign-out clears tutorial keys | none found for `localStorage` in `src/canvas-web/test` or `src/e2e/tests`. | U3 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. | U5 |
| Schema change | none. The run adds no table and no Yjs key. | none |
| Path move | none. The run moves no file. | none |
| Workflow job or step edit | none. `ci.yml` stays as it is. | none |
| New test file: canvas-web Vitest files | `src/canvas-web/vite.config.ts` includes `test/**/*.test.tsx` and `test/**/*.test.ts`. | U1, U2, U3 |
| New test file: `src/e2e/tests/tutorial.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. | U4 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `1d05c1b`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/tutorial.ts` | new | U1 |
| `src/canvas-web/test/tutorial.test.ts` | new | U1 |
| `src/canvas-web/src/tutorialProgress.ts` | new | U2 |
| `src/canvas-web/test/tutorial-progress.test.ts` | new | U2 |
| `src/canvas-web/src/TutorialPanel.tsx` | new | U3 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | new | U3 |
| `src/canvas-web/src/CanvasPage.tsx` | b6fa8f4 | U3 |
| `src/canvas-web/src/main.tsx` | b6fa8f4 | U3 |
| `src/canvas-web/src/styles.css` | b6fa8f4 | U3 |
| `src/e2e/tests/tutorial.spec.ts` | new | U4 |
| `README.md` | b6fa8f4 | U5 |
| `docs/architecture-overview.md` | b6fa8f4 | U5 |
| `src/canvas-web/component.yml` | b6fa8f4 | U5 |
| `src/canvas-web/docs/data-contract.md` | de83ad8 | U5 |
| `src/canvas-web/docs/interface-contract.md` | b6fa8f4 | U5 |
| `src/canvas-web/docs/test-coverage.md` | b6fa8f4 | U5 |
| `src/e2e/component.yml` | b6fa8f4 | U5 |
| `src/e2e/docs/test-coverage.md` | b6fa8f4 | U5 |
| `product.yml` | b6fa8f4 | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Engine and steps (canvas-web, REQ-001 and REQ-002)

- `src/tutorial.ts` exports `snapshotCanvas`, `newStickiesOfKind`, `movedSticky`, `isStepComplete`, and `TUTORIAL_STEPS`.
- `test/tutorial.test.ts` covers REQ-001 AC-1 to AC-3 and REQ-002 AC-1 to AC-3.

### U2 - Saved progress (canvas-web, REQ-004)

- `src/tutorialProgress.ts` exports `createTutorialProgress` and `clearAllTutorialProgress`.
- `test/tutorial-progress.test.ts` covers AC-1 to AC-3 with an in-memory storage and a throwing storage.

### U3 - Panel (canvas-web, REQ-003 AC-1 and AC-2)

- `src/TutorialPanel.tsx` follows REQ-003. `CanvasPage.tsx` adds it to the header with the optional `tutorialProgress` prop.
- `main.tsx` builds the progress store from the subject and clears tutorial keys at sign-out. `styles.css` styles the panel.
- `test/tutorial-panel.test.tsx` covers AC-1 and AC-2 with a real Yjs document.

### U4 - Browser test (e2e, REQ-003 AC-3)

- `tutorial.spec.ts`: two browsers sign in on one canvas. The first follows every step. The second lists the five domain events. axe-core finds no serious or critical issue with the panel open.

### U5 - Living docs

- `README.md` and `docs/architecture-overview.md` describe the tutorial.
- canvas-web updates its `component.yml`, data contract, interface contract, and test coverage. e2e updates its `component.yml` and test coverage.
- `product.yml` moves to 0.17.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/tutorial.ts`, `src/canvas-web/test/tutorial.test.ts` | 1 | U2 and U3 import its snapshot type | none |
| U2 | U1 | `src/canvas-web/src/tutorialProgress.ts`, `src/canvas-web/test/tutorial-progress.test.ts` | 2 | Needs the U1 snapshot type | none |
| U3 | U1, U2 | `src/canvas-web/src/TutorialPanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/main.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/tutorial-panel.test.tsx` | 3 | Needs the engine and the store | none |
| U4 | U3 | `src/e2e/tests/tutorial.spec.ts` | 4 | none | port:1234, port:5173, port:8080 |
| U5 | U3 | `README.md`, `docs/architecture-overview.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/data-contract.md`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 4 | none | none |

- `pnpm-lock.yaml`: no unit changes it, as the run adds no library.
- Ports: only U4 binds ports 1234, 5173, and 8080.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | A step may count work by any collaborator | A later row filters by the local actor |
| A-002 | localStorage is available in supported browsers | The tutorial runs without saved progress |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

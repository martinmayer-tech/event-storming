# Execution Plan - Collaboration tutorial

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000028-tutorial-collaboration
**Version:** 0.19.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-collaboration-section.md](requirements/req-001-collaboration-section.md) | A Collaboration section and the activity input |
| [req-002-share-step.md](requirements/req-002-share-step.md) | A sent invite completes the share step |
| [req-003-presence-step.md](requirements/req-003-presence-step.md) | Two persons complete the presence step |
| [req-004-history-step.md](requirements/req-004-history-step.md) | Opening History completes the history step |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Every step check over 2,000 stickies | under 10 ms on average over 100 runs | `tutorial.test.ts` 0000026 AC-3, which loops over every checked step |
| NFR-002 | Performance | Time from a second person joining to "Step complete" | under 1 s | REQ-003 AC-1 Playwright test |
| NFR-003 | Privacy | Emails, names, or text in tutorial events | 0 | REQ-002 AC-1 unit test reads the event list |
| NFR-004 | Accessibility | Serious or critical axe-core issues with the panel open at a Collaboration step | 0 | REQ-003 AC-1 Playwright test with axe-core |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000028-tutorial-collaboration |

## Data Model Summary

No table, Yjs, or localStorage change. Tutorial events live in page memory.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial events, page memory | canvas-web | an ordered list of `TutorialEvent` names | One list per page, cleared on reload |

## Component Interactions

```mermaid
flowchart LR
  Share[SharePanel] -- "invite-sent" --> Page[CanvasPage]
  History[HistoryPanel] -- "history-opened" --> Page
  Presence[presence push] -- "actors" --> Page
  Page -- "people and events" --> Panel[TutorialPanel]
  Panel -- "events since the step began" --> Engine[tutorial.ts]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change: 20 steps, not 16 | `src/canvas-web/test/tutorial-panel.test.tsx:73` to `:196` read "of 16", and `:152` loops to 16. `src/canvas-web/test/tutorial.test.ts:111` and `:217` list the ids and sections. `src/e2e/tests/tutorial.spec.ts:61` to `:130` read "of 16". | U1, U2, U4 |
| Public interface change: a check takes `TutorialActivity` | `src/canvas-web/test/tutorial.test.ts` calls `isStepComplete` with three arguments. The fourth argument defaults to no activity, so the calls stay valid. | U1 |
| Public interface change: `SharePanel` gains `onInvite` | `src/canvas-web/test/share-panel.test.tsx` renders it with `api` only. The prop is optional. | U3 |
| Public interface change: `HistoryPanel` gains `onOpen` | `src/canvas-web/test/history-panel.test.tsx` renders it with `api` only. The prop is optional. | U3 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders | U5 |
| Schema change | none | none |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none. The units extend the existing test files. | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `aa848d0`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/tutorial.ts` | aa848d0 | U1 |
| `src/canvas-web/test/tutorial.test.ts` | aa848d0 | U1 |
| `src/canvas-web/src/TutorialPanel.tsx` | aa848d0 | U2 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | aa848d0 | U2 |
| `src/canvas-web/src/SharePanel.tsx` | 678bc5e | U3 |
| `src/canvas-web/test/share-panel.test.tsx` | 678bc5e | U3 |
| `src/canvas-web/src/HistoryPanel.tsx` | 678bc5e | U3 |
| `src/canvas-web/test/history-panel.test.tsx` | 678bc5e | U3 |
| `src/canvas-web/src/CanvasPage.tsx` | bc7de23 | U3 |
| `src/e2e/tests/tutorial.spec.ts` | aa848d0 | U4 |
| `README.md` | aa848d0 | U5 |
| `src/canvas-web/component.yml` | aa848d0 | U5 |
| `src/canvas-web/docs/interface-contract.md` | aa848d0 | U5 |
| `src/canvas-web/docs/test-coverage.md` | aa848d0 | U5 |
| `src/e2e/component.yml` | aa848d0 | U5 |
| `src/e2e/docs/test-coverage.md` | aa848d0 | U5 |
| `docs/decisions-index.md` | aa848d0 | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Activity input and steps (canvas-web, REQ-001 AC-1, REQ-002 to REQ-004 checks)

- `src/tutorial.ts` adds `TutorialEvent`, `TutorialActivity`, `NO_ACTIVITY`, the Collaboration section, and the four steps. `isStepComplete` takes the activity as a fourth argument.
- `test/tutorial.test.ts` covers the order, the sections, and each check, including REQ-003 AC-2.

### U2 - Panel (canvas-web, REQ-001 AC-2 and AC-3)

- `src/TutorialPanel.tsx` takes optional `people` and `events` props. It notes the event count when a step begins.
- `test/tutorial-panel.test.tsx` moves to 20 steps and covers AC-2 and AC-3.

### U3 - Panel events and the page (canvas-web, REQ-002 AC-1 to AC-3, REQ-004 AC-1 and AC-2)

- `src/SharePanel.tsx` calls `onInvite` after a successful invite. `src/HistoryPanel.tsx` calls `onOpen` on each opening.
- `src/CanvasPage.tsx` keeps the event list, counts persons, and passes both to the panel.
- `test/share-panel.test.tsx` and `test/history-panel.test.tsx` cover the callbacks. `test/tutorial-panel.test.tsx` covers the person count on the page.

### U4 - Browser test (e2e, REQ-003 AC-1, REQ-002 AC-1, REQ-004 AC-1)

- `tutorial.spec.ts` moves to 20 steps. A new test: alice skips to `share-canvas`, invites bob, and bob opens the canvas. Then alice opens **History**. axe-core runs with the panel open.

### U5 - Living docs

- `README.md`, the canvas-web manifest and contracts, the e2e manifest and coverage, and `docs/decisions-index.md`.
- `product.yml` moves to 0.19.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/tutorial.ts`, `src/canvas-web/test/tutorial.test.ts` | 1 | U2 and U3 import its types | none |
| U2 | U1 | `src/canvas-web/src/TutorialPanel.tsx`, `src/canvas-web/test/tutorial-panel.test.tsx` | 2 | Needs the U1 activity type | none |
| U3 | U2 | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/share-panel.test.tsx`, `src/canvas-web/test/history-panel.test.tsx`, `src/canvas-web/test/tutorial-panel.test.tsx` | 3 | Passes the U2 props | none |
| U4 | U3 | `src/e2e/tests/tutorial.spec.ts` | 4 | none | port:1234, port:5173, port:8080 |
| U5 | U3 | `README.md`, `docs/decisions-index.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 4 | none | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- One presence entry per person, as ADR-0023 sets. See A-001 in the risk register.

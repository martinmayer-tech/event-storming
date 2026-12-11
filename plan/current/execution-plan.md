# Execution Plan - Proximity chat and voice tutorial

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000029-tutorial-proximity
**Version:** 0.20.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-proximity-section.md](requirements/req-001-proximity-section.md) | A Proximity section before the finish |
| [req-002-chat-step.md](requirements/req-002-chat-step.md) | A sent chat message completes the chat step |
| [req-003-voice-step.md](requirements/req-003-voice-step.md) | Joining voice completes the voice step |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Every step check over 2,000 stickies | under 10 ms on average over 100 runs | `tutorial.test.ts` 0000026 AC-3, which loops over every checked step |
| NFR-002 | Performance | Time from **Join voice** to "Step complete" | under 1 s after the voice panel shows **Leave voice** | REQ-003 AC-1 Playwright test |
| NFR-003 | Privacy | Message text in tutorial events | 0 | REQ-002 AC-1 unit test |
| NFR-004 | Accessibility | Serious or critical axe-core issues with the panel open at a Proximity step | 0 | REQ-003 AC-1 Playwright test with axe-core |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000029-tutorial-proximity |

## Data Model Summary

No table, Yjs, or localStorage change. Tutorial events live in page memory.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Tutorial events, page memory | canvas-web | an ordered list of `TutorialEvent` names | One list per page, cleared on reload |

## Component Interactions

```mermaid
flowchart LR
  Chat[ChatPanel] -- "chat-sent" --> Page[CanvasPage]
  Voice[voice manager] -- "state joined" --> Page
  Page -- "events" --> Panel[TutorialPanel]
  Panel -- "events since the step began" --> Engine[tutorial.ts]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Output change: 23 steps, not 20 | `src/canvas-web/test/tutorial-panel.test.tsx:74` to `:222` read "of 20", and `:154` loops to 20. `src/canvas-web/test/tutorial.test.ts:117`, `:227`, and `:293` list the ids and sections. `src/e2e/tests/tutorial.spec.ts:62` to `:196` read "of 20". | U1, U2, U3 |
| Public interface change: `TutorialEvent` gains two names | none found. Tests pass literal names. | U1 |
| Public interface change: `ChatPanel` gains `onSend` | `src/canvas-web/test/chat-panel.test.tsx` renders it without the prop. The prop is optional. | U2 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders | U4 |
| Schema change | none | none |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none. The units extend the existing test files. | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `ca8943d`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/tutorial.ts` | ca8943d | U1 |
| `src/canvas-web/test/tutorial.test.ts` | ca8943d | U1 |
| `src/canvas-web/src/ChatPanel.tsx` | 676fb02 | U2 |
| `src/canvas-web/test/chat-panel.test.tsx` | 676fb02 | U2 |
| `src/canvas-web/src/CanvasPage.tsx` | ca8943d | U2 |
| `src/canvas-web/src/voice.ts` | b6fa8f4 | U2 |
| `src/canvas-web/test/voice-manager.test.ts` | b6fa8f4 | U2 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | ca8943d | U2 |
| `src/e2e/tests/tutorial.spec.ts` | ca8943d | U3 |
| `README.md` | ca8943d | U4 |
| `src/canvas-web/component.yml` | ca8943d | U4 |
| `src/canvas-web/docs/interface-contract.md` | ca8943d | U4 |
| `src/canvas-web/docs/test-coverage.md` | ca8943d | U4 |
| `src/e2e/component.yml` | ca8943d | U4 |
| `src/e2e/docs/test-coverage.md` | ca8943d | U4 |
| `docs/decisions-index.md` | ca8943d | U4 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Steps and events (canvas-web, REQ-001, REQ-002 and REQ-003 checks)

- `src/tutorial.ts` adds `chat-sent` and `voice-joined`, the Proximity section, three steps, and new finish text.
- `test/tutorial.test.ts` covers the order, the section, each check, and the finish text.

### U2 - Chat callback and the page (canvas-web, REQ-002 AC-1 and AC-2, REQ-003 AC-1 and AC-2)

- `src/ChatPanel.tsx` calls `onSend` after a message the server accepts.
- `src/CanvasPage.tsx` records `chat-sent`, and records `voice-joined` when the voice manager state moves into `joined`.
- `src/voice.ts` adds `onVoiceJoined`, which the page uses. `test/voice-manager.test.ts` covers it with a fake manager.
- `test/chat-panel.test.tsx` covers the callback. `test/tutorial-panel.test.tsx` moves to 23 steps.

### U3 - Browser test (e2e, REQ-002 AC-1, REQ-003 AC-1)

- `tutorial.spec.ts` moves to 23 steps. A new test with fake media sends a chat message and joins voice from the tutorial. axe-core runs with the panel open.

### U4 - Living docs

- `README.md`, the canvas-web manifest and contracts, the e2e manifest and coverage, and `docs/decisions-index.md`.
- `product.yml` moves to 0.20.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/tutorial.ts`, `src/canvas-web/test/tutorial.test.ts` | 1 | U2 uses its event names | none |
| U2 | U1 | `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/voice.ts`, `src/canvas-web/test/chat-panel.test.tsx`, `src/canvas-web/test/voice-manager.test.ts`, `src/canvas-web/test/tutorial-panel.test.tsx` | 2 | Needs the U1 event names | none |
| U3 | U2 | `src/e2e/tests/tutorial.spec.ts` | 3 | none | port:1234, port:5173, port:8080 |
| U4 | U2 | `README.md`, `docs/decisions-index.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 3 | none | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- A learner can finish alone. See A-001 in the risk register.

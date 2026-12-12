# Execution Plan - Voice step with a listener

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000030-tutorial-voice-listener
**Version:** 0.21.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-heard-state.md](requirements/req-001-heard-state.md) | The voice manager reports when a nearby browser receives the learner's audio |
| [req-002-voice-step-check.md](requirements/req-002-voice-step-check.md) | The voice step completes only when a second person hears the learner |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Time from the second person joining near to "Step complete" | under 10 s | REQ-002 AC-3 Playwright test |
| NFR-002 | Cost | Stats calls while joined | 1 per connected link every 1,000 ms, and 0 after leave | REQ-001 AC-3 unit test with fake timers |
| NFR-003 | Performance | Every step check over 2,000 stickies | under 10 ms on average over 100 runs | `tutorial.test.ts` 0000026 AC-3 |
| NFR-004 | Accessibility | Serious or critical axe-core issues with the panel open at the voice step | 0 | REQ-002 AC-3 Playwright test with axe-core |

## API Summary

No API change.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| none | none | No API change | 0000030-tutorial-voice-listener |

## Data Model Summary

No table, Yjs, or localStorage change. The heard state lives in page memory.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Voice state, page memory | canvas-web | `phase`, `muted`, `talking`, `heard` | One per page, cleared on reload |

## Component Interactions

```mermaid
flowchart LR
  Links[RTCPeerConnection links] -- "getStats each 1 s" --> Voice[voice manager]
  Voice -- "state heard" --> Page[CanvasPage]
  Page -- "heard prop" --> Panel[TutorialPanel]
  Panel -- "activity heard" --> Engine[tutorial.ts voice-nearby check]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `VoicePeerConnection` gains `getStats` | `src/canvas-web/test/voice-manager.test.ts:32` and `src/canvas-web/test/voice-panel.test.tsx:13` define `FakePeer` classes that must add it | U1, U2 |
| Public interface change: the joined state gains `heard` | `src/canvas-web/test/voice-manager.test.ts:121` and `:157` use `toMatchObject`, which still passes. `:293` to `:297` build joined states for `onVoiceJoined`, which goes. | U1 |
| Removal: `onVoiceJoined` and `voice-joined` | `src/canvas-web/test/voice-manager.test.ts:6` and `:262` to `:300`. `src/canvas-web/test/tutorial.test.ts:365`. | U1, U2 |
| Public interface change: `TutorialActivity` gains `heard` | `src/canvas-web/test/tutorial.test.ts:310` checks `NO_ACTIVITY`. `:324` to `:366` pass literal activities. | U2 |
| Output change: the voice step completes on a listener | `src/e2e/tests/tutorial.spec.ts:211` to `:247` expect "Step complete" after a lone join | U3 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders | U4 |
| Schema change | none | none |
| Path move | none | none |
| Workflow job or step edit | none | none |
| New test file | none. The units extend the existing test files. | none |
| Diff reader | none | none |
| Hook change | none | none |

## Branch-point reads

Read from `origin/main` at `40118b1`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/voice.ts` | d006e94 | U1 |
| `src/canvas-web/test/voice-manager.test.ts` | d006e94 | U1 |
| `src/canvas-web/test/voice-panel.test.tsx` | b6fa8f4 | U1 |
| `src/canvas-web/src/tutorial.ts` | d006e94 | U2 |
| `src/canvas-web/test/tutorial.test.ts` | d006e94 | U2 |
| `src/canvas-web/src/TutorialPanel.tsx` | ca8943d | U2 |
| `src/canvas-web/test/tutorial-panel.test.tsx` | d006e94 | U2 |
| `src/canvas-web/src/CanvasPage.tsx` | d006e94 | U2 |
| `src/e2e/tests/tutorial.spec.ts` | d006e94 | U3 |
| `README.md` | d006e94 | U4 |
| `src/canvas-web/component.yml` | d006e94 | U4 |
| `src/canvas-web/docs/interface-contract.md` | d006e94 | U4 |
| `src/canvas-web/docs/test-coverage.md` | d006e94 | U4 |
| `src/e2e/component.yml` | d006e94 | U4 |
| `src/e2e/docs/test-coverage.md` | d006e94 | U4 |
| `docs/decisions-index.md` | d006e94 | U4 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Heard state (canvas-web, REQ-001 AC-1 to AC-3)

- `src/voice.ts` adds `getStats` to `VoicePeerConnection`, `VOICE_HEARD_INTERVAL_MS`, the poll, and `heard` in the joined state.
- `test/voice-manager.test.ts` covers each criterion with fake timers and a fake stats report. Both `FakePeer` classes gain `getStats`.

### U2 - Step check and page (canvas-web, REQ-002 AC-1 and AC-2)

- `src/tutorial.ts` adds `heard` to `TutorialActivity` and `NO_ACTIVITY`, removes `voice-joined`, and changes the `voice-nearby` check and text.
- `src/TutorialPanel.tsx` takes a `heard` prop. `src/CanvasPage.tsx` reads `heard` from the voice manager state and drops `onVoiceJoined`.
- `src/voice.ts` drops `onVoiceJoined`, and `test/voice-manager.test.ts` drops its test.
- `test/tutorial.test.ts` and `test/tutorial-panel.test.tsx` cover the check and the prop.

### U3 - Browser test (e2e, REQ-002 AC-3)

- `tutorial.spec.ts` runs a learner and a second person in voice near each other with fake media. The learner's step completes within 10 s. axe-core runs with the panel open.

### U4 - Living docs

- `README.md`, the canvas-web manifest and contracts, the e2e manifest and coverage, and `docs/decisions-index.md`.
- `product.yml` moves to 0.21.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/src/voice.ts`, `src/canvas-web/test/voice-manager.test.ts`, `src/canvas-web/test/voice-panel.test.tsx` | 1 | U2 reads its heard state | none |
| U2 | U1 | `src/canvas-web/src/tutorial.ts`, `src/canvas-web/src/TutorialPanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/voice.ts`, `src/canvas-web/test/tutorial.test.ts`, `src/canvas-web/test/tutorial-panel.test.tsx`, `src/canvas-web/test/voice-manager.test.ts` | 2 | Needs the U1 heard state | none |
| U3 | U2 | `src/e2e/tests/tutorial.spec.ts` | 3 | none | port:1234, port:5173, port:8080 |
| U4 | U2 | `README.md`, `docs/decisions-index.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 3 | none | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Browsers list an audio `remote-inbound-rtp` record once the receiver reports. See A-001 in the risk register.

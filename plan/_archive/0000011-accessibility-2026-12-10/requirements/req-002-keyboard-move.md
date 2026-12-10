---
title: "Requirement: REQ-002 - Keyboard move"
summary: "Editors move a sticky with the arrow keys from a Move button in the Stickies list, and a live region reads the new position."
status: "active"
version: "0.11.0"
---
# Requirement: REQ-002 - Keyboard move

**Feature:** 0000011-accessibility
**Source:** US-002
**Priority:** must-have

## User Story

As a keyboard user, I move a sticky with the arrow keys, so that I arrange the map without a mouse.

## Functional Requirements
- Components: canvas-web for the button, the nudge, and the live region. e2e for the cross-browser test.
- The Stickies list gives an editor or owner a "Move" button per sticky, before "Edit".
  - Its accessible name reads "Move {Kind}: {text}", as "Edit {Kind}: {text}" does.
  - It carries `aria-pressed`, which reads `false` until move mode starts.
  - A viewer gets no "Move" button.
- Pressing "Move" with Enter or Space starts move mode for that sticky. `aria-pressed` turns `true`.
  - One sticky at most holds move mode. Starting it on another sticky ends it on the first.
- In move mode, the arrow keys on the button nudge the sticky by 10 canvas pixels. Shift with an arrow key nudges it by 50.
  - Each nudge writes `x` and `y` through `updateSticky` in board-model, the same call a drag makes.
  - The button calls `preventDefault` on each arrow key, so the page does not scroll.
- Enter, Escape, or a blur ends move mode. Focus stays on the "Move" button, and `aria-pressed` turns `false`.
- A polite live region (`aria-live="polite"`) reads "{Kind} {text} at x {x}, y {y}" after each nudge, with whole numbers.
  - It never reads the technology note.
- A keyboard nudge reaches another browser with p95 below 200 ms on a local run.
- Test: Vitest unit tests in `src/canvas-web/test/keyboard-move.test.tsx`. The Playwright spec `src/e2e/tests/keyboard.spec.ts` measures the latency across two browsers.

## Acceptance Criteria
- [ ] AC-1: Arrow keys nudge a sticky in move mode
  - Given an editor and a Command "Place order" at (40, 40) with the note "Runs on Kafka"
  - When the editor presses "Move Command: Place order", then ArrowRight, then Shift+ArrowDown
  - Then `aria-pressed` reads `true`, and the sticky reads (50, 40), then (50, 90)
  - And the live region reads "Command Place order at x 50, y 90" and holds no "Runs on Kafka"
- [ ] AC-2: Enter or Escape ends move mode
  - Given the sticky in move mode at (50, 90)
  - When the editor presses Escape, then ArrowLeft
  - Then `aria-pressed` reads `false`, focus stays on the "Move" button, and the sticky stays at (50, 90)
  - And the same holds for Enter in place of Escape
- [ ] AC-3: A nudge reaches other browsers, and viewers cannot move
  - Given an editor and a viewer on one canvas in two browsers
  - When the editor makes 50 keyboard nudges
  - Then the viewer's browser shows each new position with p95 below 200 ms
  - And the viewer's Stickies list holds 0 "Move" buttons

## Dependencies
- REQ-005: the keyboard spec that drives the move
- ADR-0003: the Yjs sticky shape with `x` and `y`
- ADR-0025: keyboard access and kind shapes

## Input Validation

- [ ] Input source: the `text` of each sticky from the Yjs document, read out by the live region
- [ ] Allowed character pattern: any characters. canvas-web renders the text as a React text node, never as HTML.
- [ ] maximum length: 500 characters, the existing text limit
- [ ] Failure behaviour: the live region reads the text as it stands and omits the note
- [ ] Logging policy: canvas-web logs no sticky text

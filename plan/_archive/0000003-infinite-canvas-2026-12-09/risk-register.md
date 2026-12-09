---
title: "Risk Register - Infinite canvas and performance"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.3.0"
---
# Risk Register - Infinite canvas and performance

**Feature:** 0000003-infinite-canvas
**Version:** 0.3.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | Runner speed noise makes the CI gate fail on unchanged code | medium | medium | The suite takes the median of 9 trimmed-mean runs, and sync latency has a 1 ms floor. If it flakes, the repeat count rises first. | open |
| R-002 | technical | 4,000 text objects keep the frame time above 16.7 ms on a MacBook | medium | high | Culling and hidden text below 50% zoom (ADR-0008). Bitmap fonts follow if the GPU suite fails. | open |
| R-003 | operational | The agent cannot run the GPU suite on a MacBook, so the 60 fps claim rests on the human's run | high | medium | A run here with software rendering proves the command and the report. P3 marks REQ-004 AC-3 not-verifiable. | accepted |
| R-004 | technical | A sticky drag also pans the view, because the stage hears the same pointer-down | medium | low | The sticky handler stops propagation. REQ-002 AC-3 checks it. | open |
| R-005 | technical | Wheel events scroll or zoom the page instead of the canvas | medium | low | The scene listens with `passive: false` and calls `preventDefault` | open |
| R-006 | security | The seed script writes to any canvas on a reachable server | low | low | It runs in tests only and ships in no image. Row 0000005 adds sign-in. | accepted |
| R-007 | technical | Existing e2e tests break because a pan or zoom moves stickies on screen | low | medium | A new canvas opens at the default view, so screen and canvas points match. The drag test keeps its coordinates. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Nine trimmed-mean runs keep CI noise under 10% | The gate flakes or needs a wider window | open |
| A-002 | Headless Chromium in CI runs WebGL through SwiftShader | The CI suite cannot start the scene | open |

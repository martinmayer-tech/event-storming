# Security Report - Two fingers move and zoom the board on a phone

**Feature:** 0000230-touch-pan
**Version:** 0.64.0

> It is advisory. The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** canvas-web
**Review Scope:** the diff of `StickyScene.tsx`, `touchGesture.ts`, their tests, and the browser spec

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | informational | input handling | `src/canvas-web/src/StickyScene.tsx:1593` | The window listeners read only `pointerType`, `pointerId`, `clientX`, and `clientY`. They act only on a press whose target is the board canvas. They write nothing to the document or the network. | none | accepted |
| S-002 | informational | input handling | `src/canvas-web/src/touchGesture.ts` | A non-finite point changes nothing, and fingers closer than 1 pixel give a factor of 1. `zoomAt` clamps the scale, so no input gives an infinite or zero view. | none | accepted |
| S-003 | informational | access | `src/canvas-web/src/StickyScene.tsx:1577` | The restored selection goes through the page's own select callbacks, which a viewer lacks. A viewer gains no edit through the gesture. | none | accepted |
| S-004 | informational | test data | `src/e2e/tests/touch-pan.spec.ts` | The spec signs in as the fixture user `alice` through the shared `signIn` helper. It holds no credential of its own. | none | accepted |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | none | none | none | none |

---
title: "Risk Register - Accessibility"
summary: "Technical, operational, security, and compliance risks of keyboard access, kind shapes, and automated accessibility checks with their mitigations."
status: "active"
version: "0.11.0"
---
# Risk Register - Accessibility

**Feature:** 0000011-accessibility
**Version:** 0.11.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The outline polygons raise the CI frame time beyond 10% of the stored baseline at 2,000 stickies | low | medium | Each outline draws as one `Graphics` path, as the rectangles do. P3 compares frame time against `main` through the CI performance gate. | open |
| R-002 | technical | A keyboard move sends one Yjs write per key press, and a held key floods the link | medium | low | Each press writes one small update, as a drag frame does. REQ-002 AC-3 measures p95 below 200 ms over 50 nudges. | open |
| R-003 | compliance | `@axe-core/playwright` carries the MPL-2.0 licence | low | low | The library runs in tests only and never ships in the app. The repo changes none of its files. ADR-0025 records the check. | open |
| R-004 | security | A viewer moves a sticky by keyboard | low | medium | Viewers get no "Move" button. A nudge uses the same write path as a drag, and the server refuses every viewer update. REQ-002 AC-3 checks the button count. | open |
| R-005 | security | The live region reads a technology note aloud to people nearby | low | low | The live region reads only kind, text, and position. REQ-002 AC-1 checks that the note text stays out of it. | open |
| R-006 | technical | The arrow keys on the "Canvas view" region scroll the page as well as the view | medium | low | The region calls `preventDefault` on each key it handles. REQ-001 AC-1 checks the window scroll position. | open |
| R-007 | technical | The keyboard spec breaks when a later change moves the tab order | medium | medium | The spec finds each control by its accessible name after each Tab, not by a fixed Tab count. | open |
| R-008 | technical | Escape handlers in a panel and in the edit form both fire on one key press | medium | low | Each handler stops the event once it acts. REQ-003 AC-2 and AC-3 check focus after one Escape. | open |
| R-009 | operational | The new specs add to the CI e2e run time and to its flake rate | medium | low | Each axe scan reuses one sign-in per context. The specs wait on page state, never on fixed sleeps. | open |
| R-010 | technical | Existing tests read the legend swatch as a styled `span`, and the SVG swatch breaks them | high | low | P1 lists `palette-legend.test.tsx` in the Test impact table, and the canvas-web unit updates it. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Arrow keys on the focused canvas view clash with no browser key. Likelihood medium. | A later row moves pan to other keys | open |
| A-002 | An outline shape counts as a cue beyond colour under WCAG 1.4.1. Likelihood medium. | A later row adds a glyph per kind | open |
| A-003 | "Two browsers" in the keyboard spec means two Chromium contexts, as in the other specs. Likelihood medium. | A later row adds a Firefox project to the Playwright config | open |

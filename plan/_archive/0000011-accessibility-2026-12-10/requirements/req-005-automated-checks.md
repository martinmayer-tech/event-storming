---
title: "Requirement: REQ-005 - Automated checks"
summary: "Playwright runs axe-core over every app page state and drives every canvas action by keyboard, so a regression fails CI."
status: "active"
version: "0.11.0"
---
# Requirement: REQ-005 - Automated checks

**Feature:** 0000011-accessibility
**Source:** US-005
**Priority:** must-have

## User Story

As a maintainer, I run axe-core and keyboard tests in Playwright on every pull request, so that a regression fails CI.

## Functional Requirements
- Components: e2e for both specs and the new development library.
- `src/e2e` adds `@axe-core/playwright` 4.14.1 (MPL-2.0) as a development dependency only.
- `src/e2e/tests/a11y.spec.ts` runs `AxeBuilder` with the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa`.
  - It scans each page state: the empty canvas, and a canvas with all 8 kinds at Software Design.
  - It also scans the open edit form, each open panel (Share, History, Pain points), move mode, and a viewer's canvas.
  - The spec fails on any violation of impact `serious` or `critical`, and names each rule id in the failure.
  - It never scans the Keycloak sign-in page.
- `src/e2e/tests/keyboard.spec.ts` drives every canvas action with Tab, Shift+Tab, Enter, Space, the arrow keys, and Escape only.
  - It calls no `click`, `fill`, `check`, `selectOption`, or `page.mouse` method after sign-in.
  - It covers add, choose kind, edit text and note, move, delete, pan, zoom in, zoom out, reset, and set phase.
  - It also covers pain points go-to, history, share invite and role, export JSON, and sign out.
  - The import file chooser counts as reachable once its button takes focus by Tab.
  - It runs in two browser contexts, an owner and an invited viewer, on one canvas.
- The Playwright config picks up both specs through `testDir: "tests"` in `src/e2e/playwright.config.ts`. The CI e2e job runs them on every pull request.
- Test: the two Playwright specs above.

## Acceptance Criteria
- [ ] AC-1: axe-core finds no serious or critical issue
  - Given the 8 page states listed above, each reached after sign-in
  - When `a11y.spec.ts` runs `AxeBuilder` with the five WCAG tags on each state
  - Then each state reports 0 violations of impact `serious` or `critical`
- [ ] AC-2: Every canvas action works by keyboard
  - Given an owner and a viewer signed in to one canvas in two browser contexts
  - When `keyboard.spec.ts` performs the 15 actions above with keys only, and tabs to the import button
  - Then each action shows its effect in the page, and the viewer's browser shows the owner's sticky changes
  - And a search of the spec source finds no `click(`, `fill(`, or `page.mouse` call after sign-in
- [ ] AC-3: Both specs gate CI
  - Given a pull request run of the CI e2e job
  - When Playwright lists its tests
  - Then the list holds `a11y.spec.ts` and `keyboard.spec.ts`, and both pass

## Dependencies
- REQ-001 to REQ-004: the keys, focus moves, and shapes that both specs drive
- ADR-0025: keyboard access and kind shapes, which weighs the axe binding and its licence

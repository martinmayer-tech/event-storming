---
title: "Feature Brief - Accessibility"
summary: "Every canvas action works from the keyboard, each sticky kind has a cue beyond colour, and axe-core checks in Playwright gate WCAG 2.2 AA."
status: "approved"
version: "0.11.0"
---
# Feature Brief - Accessibility

**Feature ID:** 0000011-accessibility

## Business Goal

The north star asks that axe-core checks in Playwright report zero serious or critical WCAG 2.2 AA issues. It asks that Playwright keyboard tests cover every canvas action, and that colour is never the only cue for a sticky type. Today no keyboard path pans the view or nudges a sticky. Panels keep focus on their toggle and ignore Escape. Below 50% zoom, colour alone tells five sticky kinds apart. No test runs axe-core or drives the canvas by keyboard. This row closes those gaps.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Keyboard view | As a keyboard user, I pan and zoom the canvas view with keys, so that I reach every part of the map | must-have | 1 |
| Keyboard move | As a keyboard user, I move a sticky with the arrow keys, so that I arrange the map without a mouse | must-have | 1 |
| Panel focus | As a keyboard user, I open a panel and land inside it, and Escape closes it and returns me to its toggle | must-have | 1 |
| Kind shapes | As a person who cannot tell the colours apart, I tell each sticky kind by its shape at any zoom | must-have | 1 |
| Automated checks | As a maintainer, I run axe-core and keyboard tests in Playwright on every pull request, so that a regression fails CI | must-have | 1 |

## Waves

One wave. Every story changes `canvas-web` or its browser tests.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `canvas-web` | A focusable canvas view with pan and zoom keys, a **Move** control per sticky, panel focus and Escape, and one outline shape per kind |
| `e2e` | An axe-core spec over each page state, and a keyboard spec over every canvas action |

### Data Ownership

- `sync-server` keeps owning every canvas document. A keyboard move writes the same `x` and `y` as a drag.
- No schema change and no SQL change.

### Integration Points

- A keyboard move writes through the Yjs protocol, as a drag does.
- No REST, event stream, or MCP change.

## Stack

One new development library: `@axe-core/playwright` 4.14.1 (MPL-2.0) in `src/e2e`. It runs in tests only and never ships in the app.

## Scope Boundaries

### In Scope

- Arrow keys pan the focused canvas view. Plus, minus, and zero zoom in, zoom out, and reset.
- A **Move** control per sticky in the **Stickies** list. Arrow keys nudge the sticky, and a live region reads out its position.
- Share, History, and Pain points move focus into the panel when it opens. Escape closes the panel and the edit form, and focus returns to the toggle.
- One outline shape per sticky kind, drawn at every zoom. The legend shows the same shape beside each name.
- axe-core checks of each app page state, with zero serious or critical WCAG 2.2 AA issues.
- A Playwright keyboard spec for every canvas action.

### Out of Scope

- The Keycloak sign-in page. The identity provider serves it, not this app.
- Screen reader support for the Pixi canvas itself. The **Stickies** list stays the accessible view of the map.
- A user setting for key bindings.

### Deferred

- None.

## Non-Functional Requirements

| Category | Target |
|----------|--------|
| Accessibility | axe-core reports zero serious or critical issues for tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa` on every app page state |
| Performance | The CI frame-time gate stays within 10% of the stored baseline with the new outline shapes |
| Latency | A keyboard move reaches another browser with p95 below 200 ms on a local run |

---
title: "Risk: Canvas Web"
summary: "Risks that the canvas page carries."
status: "active"
version: "0.5.0"
---
# Risk - Canvas Web

**Component:** canvas-web
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| R-001 | Headless Chromium in CI lacks WebGL, so PixiJS fails to start | low | medium | The DOM list mirrors every sticky. Tests assert through the list. |
| R-002 | The Playwright browser drifts from the pinned `@playwright/test` | medium | medium | CI installs Chromium for the pinned version |
| CW-R1 | The main bundle holds over 500 kB, which slows the first load | high | low | See `quirks.md`. Code splitting can follow with the performance work in roadmap row 3. |
| CW-R2 | Sticky text reaches the page from other clients | medium | low | React and PixiJS render it as text only. The page never parses it as HTML. |
| CW-R5 | The access token sits in session storage, where a script on the page can read it | low | high | React renders all text as text. Session storage ends with the tab, and no other origin reads it. |
| CW-R6 | The page hides edit controls for a viewer, but a modified client can still send updates | medium | low | The sync server opens a viewer read-only and drops every update |
| CW-R7 | Keycloak stays out of reach, so no visitor can sign in | low | high | The page shows "The app could not start." with a **Sign in again** link |

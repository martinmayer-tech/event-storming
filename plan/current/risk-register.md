---
title: "Risk Register - Walking skeleton"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - Walking skeleton

**Feature:** 0000001-walking-skeleton
**Version:** 0.1.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Headless Chromium in CI lacks WebGL, so PixiJS fails to start | low | medium | Tests assert through the DOM list. The page falls back to the list if PixiJS fails. | open |
| R-002 | operational | Playwright browser version drifts from the pinned `@playwright/test` | medium | medium | CI runs `playwright install chromium` for the pinned version | open |
| R-003 | security | The sync server has no auth, so anyone who reaches it can edit any canvas | high | medium | Local runs only. Row 5 adds OIDC and access control. | accepted |
| R-004 | security | Large or malformed messages exhaust server memory | low | medium | Cap the WebSocket payload at 1 MiB and check canvas ids | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Headless Chromium renders WebGL through SwiftShader | The canvas draws nothing in CI. Tests still pass through the DOM list. | open |

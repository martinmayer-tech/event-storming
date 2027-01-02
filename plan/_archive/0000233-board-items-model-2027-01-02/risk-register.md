---
title: "Risk Register - Items and drawing"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - Items and drawing

**Feature:** 0000233-board-items-model
**Version:** 0.66.0

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Many strokes slow the scene on a large board | medium | medium | Items cull by view and redraw only on change. The performance gate runs | open |
| R-002 | technical | A long stroke bloats the document | medium | low | The point cap and simplification bound each stroke | open |
| R-003 | security | A client writes a forged item | medium | medium | The update check reads every changed item against the field table | open |
| R-004 | operational | A page at 0.66.0 draws on a server at 0.64.0, which refuses the root | high | medium | The live server updates with `deploy/server/update.sh` before people draw | open |
| A-001 | technical | A capture listener sees each pointer before PixiJS in every browser | medium | medium | The browser specs run on Chromium, Firefox, and WebKit | open |

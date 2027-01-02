---
title: "Risk Register - Navigation and organisation"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - Navigation and organisation

**Feature:** 0000241-minimap-and-zoom-to-fit
**Version:** 0.68.0

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Tab on the board moves focus away from a keyboard user | medium | medium | The board takes Tab only while one topic is the selection and no field has focus | open |
| R-002 | technical | The minimap slows a pan on a large board | medium | medium | A pan draws one cached picture and one box. The content redraws at most four times a second | open |
| R-003 | security | A client writes forged tags or topic fields | medium | medium | The update check reads every changed sticky and item against its rules | open |
| R-004 | operational | A page at 0.68.0 tags an item on a server at 0.64.0, which refuses the field | high | medium | The live server updates with `deploy/server/update.sh` before people tag items | open |
| R-005 | technical | Ctrl+F on the board replaces the browser's own find | medium | low | The board takes Ctrl+F only while focus sits on the board or nowhere | open |
| A-001 | technical | A layout of the whole map on each add runs within one press | medium | medium | A unit test bounds a 200-topic layout at 5 milliseconds | open |

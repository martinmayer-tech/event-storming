---
title: "Risk Register - Connectors and snapping"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.1.0"
---
# Risk Register - Connectors and snapping

**Feature:** 0000237-connector-styles
**Version:** 0.67.0

**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Snapping moves a sticky that a browser spec drags to an exact place | medium | medium | The drag specs run locally before the push. Alt skips the snap | open |
| R-002 | technical | Many elbow connectors slow a drag | low | medium | Only elbows whose corridor meets the moving box route again. A unit test times one route | open |
| R-003 | security | A client writes a forged connector field or a long label | medium | medium | The update check reads every changed connector against its rules | open |
| R-004 | operational | A page at 0.67.0 styles a connector on a server at 0.64.0, which refuses the field | high | medium | The live server updates with `deploy/server/update.sh` before people style connectors | open |
| R-005 | technical | A reader of EventStorming flow meets a connector with an item end | medium | medium | The report, arrange, the format guide, and the summary skip or name such a connector. Unit tests cover each | open |
| A-001 | technical | A grid router over 60 nearby items runs within one drag frame | medium | medium | A unit test bounds the time, and the performance gate runs | open |

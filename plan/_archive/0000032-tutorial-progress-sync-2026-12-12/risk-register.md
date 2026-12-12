---
title: "Risk Register - Tutorial progress on the sync server"
summary: "Technical, operational, security, and compliance risks of server-side tutorial progress with their mitigations."
status: "active"
version: "0.23.0"
---
# Risk Register - Tutorial progress on the sync server

**Feature:** 0000032-tutorial-progress-sync
**Version:** 0.23.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A caller reads or writes another person's record | low | high | The subject comes from the verified token only. No path or body names one. REQ-002 AC-1 checks it. | open |
| R-002 | security | A member fills the table with large records | low | medium | One row per subject and canvas, a 256 KiB cap, and a shape check | open |
| R-003 | technical | Pushes arrive out of order and an older record wins | medium | low | The synced store sends one call at a time, the latest record last | open |
| R-004 | operational | A slow server delays the first render | medium | medium | The pull runs beside `openCanvas` and stops after 2 s | open |
| R-005 | compliance | The record keeps personal data on the server | low | low | It holds sticky ids, kinds, and positions only. Deleting the canvas deletes it. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The server record wins at page start. Likelihood medium. | A learner who went further offline in one browser loses those steps | open |

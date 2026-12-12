---
title: "Risk Register - View centre chat limit"
summary: "Technical risks of the view centre clamp with their mitigations."
status: "active"
version: "0.24.40"
---
# Risk Register - View centre chat limit

**Feature:** 0000085-view-centre-chat-limit
**Version:** 0.24.40

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A later change of the pan, zoom, or chat limits reopens the gap | low | low | A test drives the view to both offset limits at minimum zoom | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A person at the far edge accepts chat at the nearest valid point. Likelihood medium. | Chat at the edge reads a few thousand units off centre | open |

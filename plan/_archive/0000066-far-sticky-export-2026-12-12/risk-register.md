---
title: "Risk Register - Far sticky export"
summary: "Technical risks of the export clamp with their mitigations."
status: "active"
version: "0.24.21"
---
# Risk Register - Far sticky export

**Feature:** 0000066-far-sticky-export
**Version:** 0.24.21

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | An agent compares export coordinates with `GET /stickies` and sees a difference | low | low | The contract and `openapi.yaml` state the clamp | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A far sticky at the range edge after a round trip beats a failed import. Likelihood medium. | Its position moves by the excess | open |

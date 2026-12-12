---
title: "Risk Register - Far sticky centring"
summary: "Technical risks of the coordinate range with their mitigations."
status: "active"
version: "0.24.19"
---
# Risk Register - Far sticky centring

**Feature:** 0000064-far-sticky-centre
**Version:** 0.24.19

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A file that other tools wrote holds a far coordinate | low | low | The import names the sticky field, and nothing changes | open |
| R-002 | technical | A modified client writes a far sticky through Yjs, past the stored-document check | low | low | Only that sticky is out of reach. Any editor can drag it closer. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No real canvas holds a sticky past 1e8. Likelihood medium. | That sticky stays out of reach until someone drags it closer | open |

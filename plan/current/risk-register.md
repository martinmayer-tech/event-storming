---
title: "Risk Register - Canvas file round trip"
summary: "Technical risks of the canvas file round trip with their mitigations."
status: "active"
version: "0.24.5"
---
# Risk Register - Canvas file round trip

**Feature:** 0000047-canvas-file-round-trip
**Version:** 0.24.5

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A browser revokes nothing early, yet starts the download after 40 s | low | low | 40 s matches common download helpers. A retry exports again. | open |
| R-002 | security | A 15 MiB file costs memory to read before the character check | low | low | The bound stays finite. The parse frees the text. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | 40 s covers the slowest browser download start. Likelihood medium. | A rare empty download on a very slow device | open |

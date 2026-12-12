---
title: "Risk Register - coturn start argument"
summary: "Technical risks of the coturn start argument change with their mitigations."
status: "active"
version: "0.24.1"
---
# Risk Register - coturn start argument

**Feature:** 0000042-coturn-start-argument
**Version:** 0.24.1
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A later coturn image reads `/dev/null` differently | low | medium | The image tag stays at 4.6. P3 starts coturn and reads its log. | open |
| R-002 | operational | coturn reads a setting from a file the command line does not set | low | medium | `/dev/null` holds no settings. P3 checks the STUN answer. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | An empty configuration file has the same effect as `-n`. Likelihood medium. | coturn takes a default that `-n` avoided | open |

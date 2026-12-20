---
title: "Risk Register - Files for an OVHcloud server"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.103"
---
# Risk Register - Files for an OVHcloud server

**Feature:** 0000151-ovhcloud-server
**Version:** 0.24.103

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A person locks themselves out | low | high | The script needs a key first, and asks for a check in a second window | open |
| R-002 | technical | A plan cancels the server | low | high | Terraform refuses to delete it and ignores changes to the order | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | OVHcloud accepts the order codes of its public price list through Terraform. Likelihood medium. | The order stops with an error, and the person orders on the website instead. | open |

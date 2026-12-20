---
title: "Risk Register - Terraform for an AWS server"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.101"
---
# Risk Register - Terraform for an AWS server

**Feature:** 0000149-aws-terraform
**Version:** 0.24.101

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A change replaces the server and deletes its canvases | low | high | Terraform ignores such changes, and the guide says to read the plan | open |
| R-002 | technical | A person commits the state or the values | low | medium | Git ignores both, and neither holds a secret | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Lightsail in London offers the bundle `medium_3_0` and the image `ubuntu_24_04`. Likelihood medium. | `terraform apply` stops with an error before it creates the server. | open |

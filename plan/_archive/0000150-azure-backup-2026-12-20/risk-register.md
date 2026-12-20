---
title: "Risk Register - Encrypted backups in Azure Storage"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.102"
---
# Risk Register - Encrypted backups in Azure Storage

**Feature:** 0000150-azure-backup
**Version:** 0.24.102

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A person loses the secret key | low | high | The guide asks for two copies and a test restore | open |
| R-002 | technical | A thief on the server reaches for the copies | low | high | Azure keeps every version, and the server has no right to change that rule | open |
| R-003 | technical | The copy stops and nobody notices | medium | high | The call to the monitor stops too | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A real Azure account accepts `rclone` with the certificate as Azurite accepts its test key. Likelihood medium. | The copy fails, the log names the error, and the monitor alerts. | open |

# Security Report - 0000150-azure-backup

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The server may overwrite or delete a copy | deploy/azure-backup/main.tf | low | Azure keeps every version for 30 days, and the server cannot change that rule |
| The owner of the account can remove the rule until a person locks it | deploy/azure-backup/main.tf | low | The guide asks for the lock after a proven restore |
| The certificate of the server sits on its disk | deploy/server/compose.server.yml | low | It opens one container of encrypted files |

- The secret key never reaches the server, Azure, or a file of this repository.
- A setting that holds no valid public key stops the copy, and the error does not print the setting.

## Risk register cross-check

- R-001 (A person loses the secret key): mitigated. The guide asks for two copies and a test restore.
- R-002 (A thief on the server reaches for the copies): mitigated. Azure keeps every version, and the server has no right to change that rule.
- R-003 (The copy stops and nobody notices): mitigated. The call to the monitor stops too.

## Overall risk

Low. No critical or high finding.

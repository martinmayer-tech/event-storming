# Security Report - 0000208-backup-restore-drill

## Findings

None open.

## Checks

- The scratch server opens no TCP port and never touches the app's databases.
- The server refuses an older epoch before it reads any sync message.
- The notice flag holds a canvas id only, in sessionStorage.

## Residual risk

- People lose the edits they made after the backup, as a restore intends.

## Overall risk

Low. No critical, high, or medium finding.

# Security Report - 0000226-sre-safe-ops

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A git ref from the command line reaches git | `deploy/server/update.sh:33` | Low | `git rev-parse --verify --quiet "$ref^{commit}"` resolves it, and only the full hash goes further. Git refuses a ref that starts with a dash as a revision. |
| A backup name reaches shell commands | `deploy/server/rebuild.sh:29` | Low | The name must match `[0-9]{8}T[0-9]{6}Z`, and a found name comes from the same pattern. |
| A rollback restores a backup over newer edits | `deploy/server/update.sh:105` | Medium | Only when the schema changed, and the window spans the update. R-001 stays open by design. |
| `rebuild.sh` could replace a live server | `deploy/server/rebuild.sh:51` | High | Mitigated: it refuses while the canvas database holds canvases. R-002 mitigated. |
| A script prints a setting | `update.sh`, `rebuild.sh` | High | Mitigated: neither prints a value of the settings. The tests check the output against a test password. R-005 mitigated. |
| The record names commits and a backup | `last-update.txt` beside the settings | Low | It holds no secret. The settings folder stays private. |
| More copies leave the server | `deploy/server/offsite.sh` | Low | Each copy is still encrypted with `age` before it leaves (ADR-0167). |
| The CI job deletes every Docker image | `.github/workflows/ci.yml` job `ops` | Low | Only with `REHEARSAL_COLD=1` on an ephemeral runner. A local run keeps images. |

No new dependency. No credential appears in the change. The rehearsal uses `setup.sh` test values and `rebuild-test-password` style stand-ins.

## Overall risk

Low. No open critical or high finding.

## Before production

1. Run `deploy/server/update.sh` for the next update, and keep the backup name it prints.
2. Set DNS records to a time to live of 300 seconds, so a rebuild meets its target.

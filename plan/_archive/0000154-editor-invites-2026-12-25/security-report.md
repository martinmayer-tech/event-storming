# Security Report - 0000154-editor-invites

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| An editor can add people to a board without the owner | `src/sync-server/src/api.ts` | low | The human asked for it. The member list shows every invite, and the owner withdraws or removes anyone |

- The store checks for an existing member or invite inside the transaction that locks the canvas row. Two invites at once can't change a role.
- An editor's own email matches their member row, so it answers `already-shared`.
- Agent tokens hold no member row, so the invite route still refuses them with `not-member`.
- Log lines hold subjects and error codes, never an email.

## Risk register cross-check

- An editor raises a viewer to editor through an invite: mitigated. The new-only mode refuses the email, and tests cover it on both stores.
- Two invites race: mitigated by the row lock.

## Overall risk

Low. No critical, high, or medium finding.

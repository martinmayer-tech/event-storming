# Security Report - 0000209-proximity-realm-and-ci-limits

## Findings

None open.

## Checks

- `event-storming-backend` has a service account only, `fullScopeAllowed: false`, and no role. Its tokens carry the audience `proximity-chat` and no realm role.
- `proximity-setup.sh` passes secrets on the input of the container only, never prints one, and keeps the settings file at mode 600.
- A client that exists keeps its secret. Two secrets that differ stop the script with no change.
- An agent name that holds `@` reaches the service as "Agent", so an email address never shows in chat.
- The CI cache holds a public image built from a pinned public commit. A set `PROXIMITY_CONTEXT` never writes to it.

## Residual risk

- An undo of the update to 0.57.0 loses the board edits since the backup, as the guide says.

## Overall risk

Low. No critical, high, or medium finding.

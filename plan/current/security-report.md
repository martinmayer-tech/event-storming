# Security Report - 0000211-rename-agent-tokens

## Findings

None open.

## Checks

- Only the roles that may revoke a token may rename it: the board owner, or a team Owner or Admin. An editor, a viewer, and an agent get 403.
- A rename answer holds no secret, and no log line holds a secret or a hash. The rename keeps the secret, so no agent loses access.
- A new name passes the same checks as a new token: length, control characters, lone surrogates, and `@`. The page renders names as text, never as HTML.
- A revoked token, or a token of another board, gets 404, so a rename reveals nothing about other boards.
- `GET /api/v1/version` needs no sign-in and names only the product version and a short commit. It reads `APP_COMMIT` only when it is a hex hash.
- `get_board_summary` reads the version with no token, so the agent's secret never goes to that route.

## Residual risk

- Anyone who can reach the server learns its version. The version is also in the public repository, so this adds little.

## Overall risk

Low. No critical, high, or medium finding.

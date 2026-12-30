# REQ-001: an owner renames an agent token

## Acceptance criteria

- AC-1: `PATCH /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` with `{name}` renames a board token. Only the board's owner may call it, as for Rotate.
- AC-2: `PATCH /api/v1/team/agent-tokens/{tokenId}` with `{name}` renames a token of either scope. Only a team Owner or Admin may call it.
- AC-3: a new name follows the rules of a new token. A bad name answers 400 `invalid-body`, and a revoked or unknown token answers 404 `token-not-found`.
- AC-4: a rename keeps the secret, the role, the expiry, and the boards. It works on an active or an expired token.

# REQ-002: the board and team routes rotate and regenerate tokens

## Acceptance criteria

- AC-1: `POST /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}/rotate` renews a board token for the board owner, and answers the secret once.
- AC-2: `POST /api/v1/team/agent-tokens/{tokenId}/rotate` renews a token of either scope for an Owner or Admin.
- AC-3: both routes close the open connections of the old secret on each board of the token.
- AC-4: the lists carry `status`, and a bad expiry, a revoked token, or a full board get the same refusals as an issue.

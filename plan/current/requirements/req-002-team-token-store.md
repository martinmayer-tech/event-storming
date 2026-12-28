# REQ-002: Team tokens in the store

## Acceptance criteria

- AC-1: `issueTeam` returns a secret once and a team record with no canvas. The team holds at most 20 active team tokens.
- AC-2: a team token reaches only the boards it created, with its own role.
- AC-3: `listAll` lists every active token without a secret or hash.
- AC-4: `revokeAny` and `revokeCreatedBy` end tokens of either scope and name the boards to close.
- AC-5: the store keeps only the SHA-256 hash, and no log line holds a secret.

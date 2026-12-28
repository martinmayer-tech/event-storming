# REQ-004: No empty board after a failed token record

## Acceptance criteria

- AC-1: `releaseClaim` deletes a board only while its owner is its sole member, with no invite and no saved document, on both stores.
- AC-2: a team token revoked between the claim and the record gets 401 `invalid-token`. The issuer holds no new board, on memory and on PostgreSQL.
- AC-3: a token filled between the claim and the record gets 409 `board-limit`, and the issuer holds no new board.

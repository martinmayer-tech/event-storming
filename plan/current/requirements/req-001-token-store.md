# REQ-001: the token store lists, renews, and removes expired tokens

## Acceptance criteria

- AC-1: `list` and `listAll` return active tokens and tokens that expired in the last 90 days, each with a status. Revoked tokens stay out.
- AC-2: `renew` gives a token that nobody revoked a new secret and a new expiry. It keeps the id, name, role, scope, issuer, and boards.
- AC-3: the old secret stops at once, and the store keeps only the hash of the new one.
- AC-4: a renewal of an expired token counts against the active token limit. A renewal of an active token does not.
- AC-5: revoke ends an expired token too, so a person can clear it from the list.
- AC-6: no log line holds a secret or a hash.

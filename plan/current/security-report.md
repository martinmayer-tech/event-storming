# Security Report - 0000152-miro-smooth-ui

## Findings

None open.

## Checks

- Both rotate routes reuse the role checks of the revoke routes. The board route serves the owner alone, and the team route serves Owners and Admins. An agent token gets 403 `human-only`.
- A rotate stops the old secret at once, because the row holds the new hash only. The server closes the old secret's Yjs connections and event streams on each board.
- The fresh secret leaves once, in the answer. Logs name the token id and whether it had expired, never a secret or a hash.
- A regenerate counts against the active token limit under the same lock as an issue, so a full board or team gets 409 `token-limit`.
- A revoked token never comes back. A person's removal from the team now ends their expired tokens too, so nobody can regenerate them.
- The board route renews only a token of its own board, so an owner can't touch another board's token.
- The body takes at most one expiry field with the issue limits. Anything else gets 400 `invalid-body`.
- The tests and the screenshots never print a token value. Each screenshot masks the secret field.
- No new dependency.

## Residual risk

- A rotate keeps the issue time and the issuer, so an audit of when a secret began reads the log, not the row.
- An expired token stays listed for 90 days, with its name and boards visible to the owner or to Owners and Admins.

## Overall risk

Low. No critical, high, or medium finding.

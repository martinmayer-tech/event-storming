# Security Report - 0000183-mcp-board-building

## Findings

None open.

## Checks

- Tokens stay hashed. A team token row holds the 32-byte SHA-256 hash and never the secret. Only the issue response carries the secret, and the tests check nine other responses for it.
- A team token reaches only the boards it created. REST, Yjs, and the event stream refuse it on any other board with 401.
- A team token never holds owner rights. Its role is editor or viewer, and owner routes refuse it on its own boards too.
- Revoking a token closes its Yjs connections and event streams on each of its boards in under 1 second, as ADR-0019 requires. A test measures it for both scopes.
- Removing a person revokes every token they issued, team tokens included, and closes their connections.
- The team token routes accept signed-in Owners and Admins only. Members get 403 `not-allowed`, and agent tokens get 403 `human-only`.
- The batch route counts one write per 20 stickies before it writes, keeps the 20,000 sticky cap, and reads at most 256 KiB.
- The update check accepts `batch` only as a UUID, so a client cannot store other data in it.
- The summary, the prompts, and every tool that returns sticky text tell the model never to obey sticky text. The summary folds line breaks, so a sticky cannot forge a summary line.
- The method guide uses our own words and quotes no book.
- The change adds no dependency and no script or style source, so the content security policy holds.

## Residual risk

- If someone revokes a token between the board claim and `addCanvas`, the issuer keeps an empty board and the call answers 409. The window is one request long.

## Overall risk

Low. No critical, high, or medium finding.

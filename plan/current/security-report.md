# Security Report - 0000185-agent-batch-polish

## Findings

None open.

## Checks

- The new team-tokens route never returns a secret or a hash. A test checks the body for the secret.
- Only board members read the route. A non-member gets 403 `not-member`, and an agent token gets 403 `human-only`, so a token cannot list other tokens.
- The route lists team tokens only. Board tokens stay in the owner-only Agents section.
- The Share panel offers no action on team tokens. Only team Owners and Admins change them, on the **Agent tokens** page.
- Board creation no longer leaves a board owned by the issuer after a revoked token's request. ADR-0194 listed this window as residual risk, and this change closes it.
- `releaseClaim` deletes a board in one statement, and only while nobody else holds it and the board holds no document. A join or a save at the same moment keeps the board.
- The change adds no dependency and no script or style source, so the content security policy holds.

## Residual risk

- The route reads every active token and filters them in memory. The server holds at most 20 active team tokens and 20 board tokens per board, so the cost stays small.

## Overall risk

Low. No critical, high, or medium finding.

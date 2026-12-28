# Security Report - 0000191-mcp-feedback-fixes

## Findings

None open.

## Checks

- The batch body caps each list: 200 stickies, 20 lanes, 50 frames, and 400 connectors. Keys match a fixed pattern of 1 to 64 characters.
- A batch counts one write per 20 objects against the call limit, so a large batch cannot dodge the rate limit.
- A connector end must name a key in the same batch or a sticky on the board. A bad end refuses the whole batch with no write.
- The tidy route takes an empty body only, needs an editor token, and writes in one transaction.
- A REST write by an agent writes the token name into the people root on the server side. Clients still cannot write that root.
- The People list leaves out agent subjects, so a token name never shows as a person.
- A board token gets 403 `team-token-required` on the team-only routes. The reply names no team data.
- Token expiry stays capped at 8,760 hours. The server refuses any value outside the eleven choices or the hour range.
- The phase label passes the object name rule, so it holds no control character or bidirectional override.
- The change adds no dependency.

## Residual risk

- A 12-month token stays valid for a year if it leaks. The forms warn about it, and the owner can revoke it.

## Overall risk

Low. No critical, high, or medium finding.

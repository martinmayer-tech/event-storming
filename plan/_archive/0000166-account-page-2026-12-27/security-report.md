# Security Report - 0000166-account-page

## Findings

None open. The review found one gap during the build and closed it.

- A stolen session could move a Member's or Admin's email to the thief's own mailbox with no warning. The old address now hears of every own change and holds a block link, as for an Owner (ADR-0176).

## Checks

- `PATCH /api/v1/team/me` keeps the team API's checks: a person's sign-in, an allowed origin, the call limiter, and an enabled account. An agent token gets `403 human-only`, and a forged or missing token gets 401.
- The route takes only `firstName`, `lastName`, and `email`. A `role` answers `403 not-allowed`, so nobody sets their own role. The server checks each value with the team API's rules.
- A new email never applies before the new address confirms it. The confirm token holds 32 random bytes. The server stores only its SHA-256 hash, compares hashes in constant time, and accepts each token once, within seven days.
- The confirm route needs no sign-in, as the block route. It checks the origin and the body shape, and an unknown token answers 404 with no hint.
- The server refuses an address another person holds, at the request and again at the confirmation.
- The password change runs on the sign-in service. The app never sees a password. The return path passes `safeReturnPath`, so a crafted path can't send the person to another site.
- React escapes every name and address on the page. No log line holds an email address or a token.

## Overall risk

Low. No critical, high, or medium finding.

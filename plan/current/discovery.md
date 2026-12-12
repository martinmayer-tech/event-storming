---
title: "Discovery - 0000069-owner-email-refresh"
summary: "Raw findings before the self-check for the owner email fix."
---
# Discovery - 0000069-owner-email-refresh

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000068 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #70 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.23`. sync-server `0.18.7`.
- A scratch probe ran a real sync server on the memory store:
  - The owner claimed canvas `c2` with an unverified email. Their member row stored `email: null`.
  - The owner then signed in with that email verified and invited their own address. The route answered 200 and created an invite.
  - A second `resolveRole` with the verified email left the member row at `email: null`.
- `resolveRole` in both stores (`access.ts:100` and `:207`) writes the email only when it creates a member row. It never updates it.
- `putInvite` (`access.ts:136` and `:316`) finds the owner by the stored email. A null email never matches, so the `is-owner` refusal never fires.
- The sharing routes read the role through `listAccess` (`api.ts:310`). They never call `resolveRole`, so a REST call cannot refresh the row.
- The route has the caller's verified claims in `caller.verified` (`api.ts:38`).
- `canvas_members.email` allows 254 characters at most (`migrations/002_canvas_access.sql`). `verifiedEmail` (`access.ts:81`) applies no length limit.
- Tests: `sync-server/test/access.test.ts` and `api.test.ts`.
- Constraining ADRs: ADR-0014 (access), ADR-0084 (same-role re-invite).
- Backlog: empty.
- Repo instructions: none.

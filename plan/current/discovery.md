---
title: "Discovery - 0000094-memory-invite-order"
summary: "Raw findings before the self-check for the memory invite order."
---
# Discovery - 0000094-memory-invite-order

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000093 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #95 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.48`. sync-server `0.18.19`.
- `putInvite` in the memory store (`access.ts:159`) sets the invite in a Map. A re-invite keeps the Map position of the first invite.
- The PostgreSQL store lists invites `order by invited_at, email` (`access.ts:321`), and a re-invite sets `invited_at = now()`.
- A probe (hunt pass 8, `inviteorder.mts`) invited a, then b, then a again. Memory listed a before b. PostgreSQL listed b before a.
- `GET /members` returns the list, and the Share panel shows it in that order.
- `access.test.ts` runs one contract against both stores.
- Constraining ADRs: ADR-0099 (access tables), ADR-0084 (re-invite).
- Backlog: empty.
- Repo instructions: none.

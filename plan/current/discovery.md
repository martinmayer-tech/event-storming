---
title: "Discovery - 0000083-email-lowercase-length"
summary: "Raw findings before the self-check for the email lowercase length."
---
# Discovery - 0000083-email-lowercase-length

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000082 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #84 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.37`. sync-server `0.18.12`.
- The invite route checks the email length, then lower-cases it (`api.ts:190`, `api.ts:193`).
- `verifiedEmail` does the same for a signed-in member (`access.ts:85`, `access.ts:86`).
- PostgreSQL checks `char_length(email) <= 254` (`migrations/002_canvas_access.sql`).
- U+0130 lower-cases to 2 code points. A probe (hunt pass 6, `pgemail.mts`) lower-cased a 253-character email to 263.
- On PostgreSQL the invite got 500, and `resolveRole` threw 23514. That member could not open any canvas.
- The memory store kept the 263-character email, so the two stores differ.
- Constraining ADRs: ADR-0014 (roles), ADR-0069 era email rule from 0000069 (an over-long email leaves the stored email alone).
- Backlog: empty.
- Repo instructions: none.

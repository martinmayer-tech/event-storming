---
title: "Discovery - 0000098-long-username-kept"
summary: "Raw findings before the self-check for the long username fallback."
---
# Discovery - 0000098-long-username-kept

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000097 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #99 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.52`. sync-server `0.18.20`.
- `createTokenVerifier` (`auth.ts:99`) reads `preferred_username` through `optionalString(value, 255)`. A claim over 255 UTF-16 units becomes `undefined`.
- `personName` (`presence.ts:57`) then falls back to "Person " plus 8 subject characters. With the claim, it cuts to 64 code points.
- A probe (hunt pass 9, `longname.mts`) gave 255 letters a 64-letter name. 256 letters and 128 emoji gave "Person owner-su".
- The token cap of 8,192 characters (`MAX_TOKEN_LENGTH`) already bounds every claim.
- The sync-server contract says the name is the claim "cut to 64 characters". canvas-web counts code points since ADR-0113.
- Backlog: empty.
- Repo instructions: none.

---
title: "Discovery - 0000097-web-display-name-code-points"
summary: "Raw findings before the self-check for the web display name cut."
---
# Discovery - 0000097-web-display-name-code-points

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000096 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #98 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.51`. canvas-web `0.24.29`.
- `displayName` in `auth.ts:97` cuts the `preferred_username` with `slice(0, 64)`, which counts UTF-16 code units.
- The server's `personName` (`presence.ts:57`) cuts at 64 code points.
- A probe (hunt pass 9, `dispname.mts`) gave 40 emoji: the menu kept 32, and presence kept 40. With "a" plus 40 emoji, the menu ended in a lone surrogate.
- The canvas-web contract says the menu shows the claim "cut at 64 characters".
- ADR-0079 made clients count text limits in code points, as the server does.
- Backlog: empty.
- Repo instructions: none.

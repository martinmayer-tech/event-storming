---
title: "Discovery - 0000135-signed-in-user-limits"
summary: "Raw findings before the self-check for Size and rate limits for signed-in users."
---
# Discovery - 0000135-signed-in-user-limits

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000135-signed-in-user-limits` at `origin/main` after PR #137 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.86`.
- Chat and tutorial progress have rate limits. No other REST route has one.
- No cap covers the stickies on one canvas. ADR-0112 lets an export of 10,001 stickies import again.
- Any signed-in person claims an unclaimed canvas by opening it, with no cap (`src/sync-server/src/access.ts`).
- Each REST write copies the whole document, so cost grows with the canvas.
- The server has no route that deletes a canvas, so a low owner cap could lock out a real person.
- Backlog: pulled in 0000135. The other entries serve later rows.
- Repo instructions: none.

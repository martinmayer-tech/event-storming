---
title: "Discovery - 0000155-admin-centre"
summary: "Raw findings before the self-check for The admin centre page."
---
# Discovery - 0000155-admin-centre

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000155-admin-centre` at `origin/main` after PR #167 |
| Skills inbox | `empty` |
| Track | `standard` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.105`.
- The team API from 0000153 serves `/api/v1/team`. It answers 403 `not-allowed` to Members on the people routes, and `/team/me` to anyone in the team.
- A person reads as removed when `enabled` is false, and as waiting for set-up when `emailVerified` is false.
- `main.tsx` opens a canvas for every path. It reads `/c/{canvasId}` and sends any other path to a new canvas.
- nginx serves `index.html` for every path, so a `/team` page needs no server change.
- `UserMenu` shows the user name and **Sign out**. It knows nothing of team roles.
- The e2e realm makes alice an Owner, bob an Admin, and carol a Member.
- Backlog: 0000152 waits for a later goal.
- Repo instructions: none.

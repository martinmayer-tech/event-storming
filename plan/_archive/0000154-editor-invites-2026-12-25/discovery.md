---
title: "Discovery - 0000154-editor-invites"
summary: "Raw findings before the self-check for Editors invite people."
---
# Discovery - 0000154-editor-invites

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000154-editor-invites` at `origin/main` after PR #166 |
| Skills inbox | `empty` |
| Track | `standard` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.104`.
- `PUT /api/v1/canvases/{canvasId}/invites/{email}` answers 403 `not-owner` to every caller but the owner.
- The same route also changes the role of a member whose email matches. An editor must not reach that path.
- `putInvite` in both access stores decides between a new invite, a role change, and no change.
- The **Share** panel in canvas-web shows the invite form only when the caller's role is `owner`.
- Withdraw and remove stay owner only, as the human asked.
- Backlog: 0000152 waits for a later goal.
- Repo instructions: none.

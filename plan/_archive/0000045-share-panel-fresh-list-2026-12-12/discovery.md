---
title: "Discovery - 0000045-share-panel-fresh-list"
summary: "Raw findings before the self-check for the Share panel fresh list."
---
# Discovery - 0000045-share-panel-fresh-list

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000044 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `2328963` after PR #46 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.2`, under `max-component-version`. `canvas-web` is at `0.24.2`.
- `SharePanel` keeps `access` across a close. `toggle` starts a fresh `listAccess` call on open but leaves the old list on screen.
- Until the call returns, the owner sees the old Members and Pending invites lists with live **Remove** and **Withdraw** buttons.
- If the call fails, the old list stays beside the error.
- `refresh` has no generation check. A slow answer from an earlier open or change can replace a newer one.
- `AgentsSection` in the same file already drops late answers with a `live` flag.
- Tests: `src/canvas-web/test/share-panel.test.tsx` with a fake `ShareApi`.
- Constraining ADRs: ADR-0014 (sharing) and ADR-0025 (keyboard access).
- Backlog: empty.
- Repo instructions: none.

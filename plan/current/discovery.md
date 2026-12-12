---
title: "Discovery - 0000073-share-panel-refresh"
summary: "Raw findings before the self-check for the Share panel refresh fix."
---
# Discovery - 0000073-share-panel-refresh

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000072 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #74 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.27`. canvas-web `0.24.22`.
- A jsdom probe rendered `SharePanel` with a fake `ShareApi`:
  - The panel listed a pending invite for Bob.
  - Bob accepted it elsewhere, so the server held Bob as a member and no invite.
  - Each **Withdraw** click got a 404. The panel still listed the invite, did not list Bob, and called `listAccess` once in total.
- `SharePanel` `change()` (`SharePanel.tsx:226`) calls `refresh()` only after a successful action.
- `AgentsSection` `change()` (`SharePanel.tsx:76`) has the same shape. A revoke of a token that someone else revoked keeps the token listed.
- Tests: `canvas-web/test/share-panel.test.tsx` covers refused invites and the single-submit guard.
- Constraining ADRs: ADR-0061 (fresh list), ADR-0071 (single submit).
- Backlog: empty.
- Repo instructions: none.

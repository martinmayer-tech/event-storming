---
title: "Discovery - 0000055-agent-add-single-submit"
summary: "Raw findings before the self-check for the single submit fix in the Share panel."
---
# Discovery - 0000055-agent-add-single-submit

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000054 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `833724e` after PR #56 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.9`. `canvas-web` is at `0.24.9`.
- `SharePanel.tsx` `AgentsSection.change` runs each action with no guard. A second submit starts a second request before the first ends.
- A double click on **Add agent** issues two agent tokens. The page shows only the second secret. The first token stays valid and nobody saw its secret.
- `SharePanel.change` has the same gap for **Invite**, **Remove**, and **Withdraw**. A repeated invite or delete is idempotent on the server, so it costs a request and no harm.
- Tests: `test/share-panel.test.tsx` drives a fake `ShareApi`.
- Constraining ADRs: ADR-0015 (sharing API), ADR-0019 (agent tokens), ADR-0061 (Share panel fresh list).
- Backlog: empty.
- Repo instructions: none.

---
title: "Discovery - 0000118-presence-refused-call"
summary: "Raw findings before the self-check for presence after a refused canvas route call."
---
# Discovery - 0000118-presence-refused-call

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000117 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #119 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.72`. sync-server `0.18.27`.
- `src/sync-server/src/canvasApi.ts:644` calls `onCall` right after the membership check. The viewer `read-only` check and the person-only route checks run after it.
- The person-only routes are `getIceServers`, `getTutorialProgress`, and `putTutorialProgress`. Each refuses an agent with 403 `forbidden`.
- `src/sync-server/docs/interface-contract.md:228` keeps only an authorised canvas route call present for 60 s.
- A probe (hunt pass 16, `presence403.mts`) had a viewer agent call `GET /tutorial-progress`. The server answered 403, and presence then listed the agent.
- Backlog: empty.
- Repo instructions: none.

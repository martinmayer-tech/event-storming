---
title: "Discovery - 0000084-lone-surrogate-storage"
summary: "Raw findings before the self-check for lone surrogate storage."
---
# Discovery - 0000084-lone-surrogate-storage

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000083 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #85 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.38`. sync-server `0.18.13`.
- `unstorable` refuses U+0000 in tutorial progress, since jsonb refuses it (`tutorialProgress.ts:46`, ADR-0081).
- A lone surrogate, such as `\ud800`, passes that check. jsonb refuses it with 22P02.
- A probe (hunt pass 6, `pgsurr.mts`) sent such a progress record on PostgreSQL and got 500 `server-error`.
- The OpenAPI text says any other bad body returns 400 `invalid-body` (`openapi.yaml:794`).
- The agent token name check (`agentTokens.ts:91`) also accepts a lone surrogate.
- The issue answer held `"bot\ud800"`, and the list then read `"bot�"`, since PostgreSQL text replaced it.
- The memory store keeps both values unchanged, so the two stores differ.
- Constraining ADRs: ADR-0081 (jsonb refusals), ADR-0086 (token names).
- Backlog: empty.
- Repo instructions: none.

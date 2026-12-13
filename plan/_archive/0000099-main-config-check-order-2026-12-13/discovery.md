---
title: "Discovery - 0000099-main-config-check-order"
summary: "Raw findings before the self-check for the sync server start-up check order."
---
# Discovery - 0000099-main-config-check-order

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000098 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` after PR #100 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.53`. sync-server `0.18.21`.
- `src/main.ts` checks `OIDC_ISSUER`, then `ALLOWED_ORIGINS`, then the TURN settings, then `DATABASE_URL`.
- The sync-server contract (`interface-contract.md:44-51`) states the order as issuer, origins, `DATABASE_URL`, then TURN.
- A probe (hunt pass 9, `mainorder.sh`) set a bad `TURN_URLS` with no `DATABASE_URL`. The server wrote `turn-config-invalid`, where the contract says `storage-unavailable`.
- `test/main.test.ts` checks each failure alone. No test checks two failures at once.
- Backlog: empty.
- Repo instructions: none.

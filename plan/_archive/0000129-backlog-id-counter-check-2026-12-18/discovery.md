---
title: "Discovery - 0000129-backlog-id-counter-check"
summary: "Raw findings before the self-check for the backlog id counter check."
---
# Discovery - 0000129-backlog-id-counter-check

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000128 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #129 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.80`. Pack component `ravintio-north-star` 0.18.1.
- On 2026-12-16 the counter read 0000043 while shipped ids reached 0000127. The agent reset it by hand.
- `reserve-id.mjs` trusts an existing counter. It checks ids in use only with `--init` and only when the counter is missing.
- `highestId()` scans a `plan/roadmap` folder. This repo keeps the roadmap in the file `plan/roadmap.md`, so roadmap ids go unseen.
- Backlog: empty.
- Repo instructions: none.

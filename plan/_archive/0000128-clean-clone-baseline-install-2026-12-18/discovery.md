---
title: "Discovery - 0000128-clean-clone-baseline-install"
summary: "Raw findings before the self-check for the clean-clone baseline install."
---
# Discovery - 0000128-clean-clone-baseline-install

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000127 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` at `origin/main` after PR #128, plus roadmap commits |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.79`.
- `product.yml` sets `baselineCommand: "pnpm test"`.
- `clean-clone-test.mjs` clones committed files only, so the clone has no `node_modules`.
- The baseline run at 2026-12-18T00:51Z failed in the clone: pnpm warned that `node_modules` is missing, and the suite exited 1.
- Runs 0000064, 0000125, and 0000127 fell back to the working tree for the same reason.
- Backlog: empty.
- Repo instructions: none.

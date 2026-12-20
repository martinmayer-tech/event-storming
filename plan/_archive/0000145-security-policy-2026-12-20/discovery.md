---
title: "Discovery - 0000145-security-policy"
summary: "Raw findings before the self-check for Private security reports."
---
# Discovery - 0000145-security-policy

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000145-security-policy` at `origin/main` after PR #150 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.96`.
- `gh api` reported `{"enabled":false}` for private vulnerability reporting on 2026-12-20.
- No `SECURITY.md` existed in the root, `.github`, or `docs`.
- All nine findings of the 2026-12-19 scan have merged fixes, in PRs #135 to #145.
- Backlog: pulled in 0000145. The other entries serve later rows.
- Repo instructions: none.

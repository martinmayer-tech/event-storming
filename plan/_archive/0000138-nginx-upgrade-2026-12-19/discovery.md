---
title: "Discovery - 0000138-nginx-upgrade"
summary: "Raw findings before the self-check for Supported nginx release."
---
# Discovery - 0000138-nginx-upgrade

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000138-nginx-upgrade` at `origin/main` after PR #140 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.89`.
- `src/canvas-web/Dockerfile` serves the page from `nginx:1.27-alpine`. That branch gets no more fixes.
- nginx.org lists 1.30.9 as the stable release.
- The configuration uses `listen`, `root`, and `try_files` only. All three work the same in 1.30.
- No test names the base image.
- Backlog: pulled in 0000138. The other entries serve later rows.
- Repo instructions: none.

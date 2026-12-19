---
title: "Discovery - 0000139-web-security-headers"
summary: "Raw findings before the self-check for Browser security headers."
---
# Discovery - 0000139-web-security-headers

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000139-web-security-headers` at `origin/main` after PR #141 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.90`.
- `src/canvas-web/nginx.conf` sends no security header.
- The access token sits in session storage (CW-R5), so one injected script could read it.
- The page talks to the sync server and the identity provider only. The build fixes both addresses.
- PixiJS builds functions from strings by default. Its `pixi.js/unsafe-eval` module replaces them.
- The browser tests run the Vite dev server, which needs inline scripts. `vite preview` serves the real build and can send headers.
- Backlog: pulled in 0000139. The other entries serve later rows.
- Repo instructions: none.

---
title: "Discovery - 0000001-walking-skeleton"
summary: "Raw discovery-pass findings: what the orchestrator knew before coaching began."
---
# Discovery - 0000001-walking-skeleton

> Created at the start of discovery (P0), before the first coaching question, in every adoption mode.
> Raw findings only. Decisions belong in `design.md`, the Q&A audit trail in `build-log.md`.
> Unreadable signal: say so, and coaching proceeds.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `greenfield` |
| Detection signal | `src/` holds only `README.md`. No `plan/_archive/`, no `docs/about.md`, no `product.yml`. |
| Git pre-flight | `ccr-faa7b161-q4ts8j` (single push branch). Branch contains `origin/main` (39b76ea). No prior feature to merge. |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Greenfield

- Repo instructions (`ravintio-overrides/instructions/`): None
- Version baseline: `0.1.0`
- Product id: none yet. Derived id `event-storming` from the repo name. The `gate-write` hook blocks `product.yml` until the design exists, so P2 writes it.
- Baseline: no suite yet. `baselineCommand` is `"true"` until P2 adds a suite.
- Backlog pickup: 0 entries. Review reports 0 stale entries.
- Toolchain: Node `v22.23.5`, `pnpm` and `npm` present. Docker was down. `dockerd` started in the background and answers `docker info`.
- Stack: pinned by the north-star Limits. TypeScript, React with Vite, PixiJS or Konva, Yjs, Hocuspocus, PostgreSQL, OIDC with Keycloak, Vitest, Playwright, Docker Compose, GitHub Actions.

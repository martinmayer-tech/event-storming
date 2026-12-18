---
title: "ADR 0004: Workspace layout and CI topology"
summary: "A pnpm workspace holds one package per component. CI runs services as Node processes and builds the Compose images."
status: "accepted"
component: "workspace"
version: "0.1.0"
---
# ADR-0004 - Workspace layout and CI topology

**Feature:** 0000001-walking-skeleton
**Component:** workspace
**Decided by:** agent
**Date:** 2026-12-09T01:43:18Z

## Context

The north star pins TypeScript across the frontend, server, and agent API. Docker Compose runs the stack locally. GitHub Actions runs CI. Release size for this feature is `large`, because a greenfield skeleton touches every layer.

## Decision

- A pnpm workspace holds one package per component under `src/`. End-to-end tests live in `src/e2e`.
- A root `tsconfig.base.json` and `eslint.config.js` apply to every package.
- CI runs lint, type checks, Vitest, and `pnpm audit` on Node 22. Playwright starts the services as Node processes.
- CI also runs `docker compose build` and `docker compose up --wait`, then checks both ports answer. This keeps the Compose files valid.
- `product.yml` sets `releaseSize: large` and `baselineCommand: pnpm test`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| npm workspaces | No extra tool | Slower installs, weaker strictness | pnpm is faster and present on runners |
| Playwright against Compose in CI | Tests the same images | Slower, harder to debug | The image build step covers Compose |
| Medium release size | Smaller PR | Splits the skeleton below one visible outcome | The skeleton needs every layer |

## Affected Components

| Component | Impact |
|-----------|--------|
| board-model, sync-server, canvas-web | Share the root configs |

## Consequences

**Positive:**
- One install and one lockfile for the repo.

**Negative:**
- CI end-to-end tests do not run inside the Compose images.

**Risks:**
- The Node processes may drift from the images. The Compose job limits that drift.

## Revision

The design first set `Build target: docker`. That target forbids host runtimes, but CI and Playwright run Node on the host. The build target is `local`. Docker Compose stays the local run target, and CI builds its images.

## Revision

- 2026-12-18: ADR-0143 puts `pnpm install --frozen-lockfile` before `pnpm test` in `baselineCommand`.

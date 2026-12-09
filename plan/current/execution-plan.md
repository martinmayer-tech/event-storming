# Execution Plan - Walking skeleton

**Feature:** 0000001-walking-skeleton
**Version:** 0.1.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-board-model.md](requirements/req-001-board-model.md) | Yjs schema and sticky operations |
| [req-002-sync-server.md](requirements/req-002-sync-server.md) | Hocuspocus server with id checks and health |
| [req-003-canvas-page.md](requirements/req-003-canvas-page.md) | React and PixiJS canvas page |
| [req-004-two-client-e2e.md](requirements/req-004-two-client-e2e.md) | Two-client Playwright suite |
| [req-005-run-and-ci.md](requirements/req-005-run-and-ci.md) | Docker Compose and CI workflow |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | A sticky reaches a second client | Within 1 s | Playwright REQ-004 AC-1 |
| NFR-002 | Security | The server checks canvas ids and caps message size | Ids match `^[a-z0-9-]{1,64}$`. Payload cap 1 MiB. | Integration test REQ-002 AC-2 |
| NFR-003 | Build | CI runs lint, type checks, and all tests | Every pull request | Workflow run |

## API Summary

The full contract is in `openapi-spec.yaml`. The WebSocket path follows the Hocuspocus protocol.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | /health | Liveness of the sync server | sync-server |
| WS | / | Hocuspocus sync, document name is the canvas id | sync-server |

## Data Model Summary

The full schema is in `src/sync-server/docs/data-contract.md`.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Canvas document | sync-server | canvas id | holds stickies |
| Sticky | sync-server (schema in board-model) | id, text, x, y, createdAt | belongs to one canvas |

## Component Interactions

```mermaid
flowchart LR
    W[canvas-web] -->|WebSocket, Yjs| S[sync-server]
    W -->|imports| M[board-model]
    S -->|imports| M
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| New test file | Vitest config in each package picks up `test/**/*.test.ts` | U2, U3, U4 |
| New test file | `src/e2e/playwright.config.ts` picks up `tests/*.spec.ts` | U5 |
| Workflow job or step edit | none found (new `ci.yml`) | U6 |

## Branch-point reads

| File | Commit read | Unit |
|------|-------------|------|
| package.json | new | U1 |
| pnpm-workspace.yaml | new | U1 |
| tsconfig.base.json | new | U1 |
| eslint.config.js | new | U1 |
| .gitignore | 6c27fcf local | U1 |
| src/board-model/ | new | U2 |
| src/sync-server/ | new | U3 |
| src/canvas-web/ | new | U4 |
| src/e2e/ | new | U5 |
| docker-compose.yml | new | U6 |
| .github/workflows/ci.yml | new | U6 |
| README.md | new | U6 |
| product.yml | new | U6 |

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 workspace | none | root configs, `pnpm-lock.yaml` | 1 | Every package needs the root configs and the lockfile | pnpm-lock.yaml |
| U2 board-model | U1 | `src/board-model/` | 2 | U3 and U4 import it | none |
| U3 sync-server | U2 | `src/sync-server/` | 3 | none | port:1234 |
| U4 canvas-web | U2 | `src/canvas-web/` | 3 | none | port:5173 |
| U5 e2e | U3, U4 | `src/e2e/` | 4 | Needs both services | port:1234, port:5173 |
| U6 run-and-ci | U5 | `docker-compose.yml`, `.github/workflows/ci.yml`, `README.md`, `product.yml` | 5 | none | none |
| U7 living docs | U5 | `docs/`, `src/*/docs/` | 5 | none | none |

## Assumptions

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Headless Chromium renders WebGL through SwiftShader | The canvas draws nothing in CI. Tests still pass through the DOM list. |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

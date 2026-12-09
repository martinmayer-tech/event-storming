# Component Registry

> This doc lists each component under `src/`. Its manifest in `docs/manifest/` fixes its scope.

## Components

| Component | Type | Status | Owns data | Purpose doc |
|-----------|------|--------|-----------|-------------|
| `board-model` | component-pack | active | no | [purpose](../src/board-model/docs/purpose.md) |
| `sync-server` | microservice | active | yes, canvas documents | [purpose](../src/sync-server/docs/purpose.md) |
| `canvas-web` | microfrontend | active | no | [purpose](../src/canvas-web/docs/purpose.md) |
| `e2e` | component-pack | active | yes, the performance baseline | [purpose](../src/e2e/docs/purpose.md) |

Each component keeps its manifest at `src/{component-id}/component.yml` and its docs at `src/{component-id}/docs/`.

## Test suites

| Package | Kind | Covers |
|---------|------|--------|
| `src/e2e` | Playwright end-to-end suite | `sync-server` and `canvas-web` with two browser clients: adds, kinds, edits, moves, deletes, and pan and zoom |
| `src/e2e` | Performance suites | `pnpm perf:gpu` on a MacBook GPU and `pnpm perf:ci` against the stored baseline |

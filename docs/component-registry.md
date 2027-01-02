# Component Registry

> Lists each component under `src/`. `docs/manifest/` fixes its scope.

## Components

| Component | Type | Status | Owns data | Purpose doc |
|-----------|------|--------|-----------|-------------|
| `board-model` | component-pack | active | yes, file-capped canvas JSON v2 (ADR-0112), checked items (ADR-0240), lower-case ids (ADR-0077), bounded coordinates (ADR-0080), ordered times (ADR-0160), surrogates (ADR-0107), single-value fields (ADR-0127). It checks rich items (ADR-0248 to ADR-0255) | [purpose](../src/board-model/docs/purpose.md) |
| `sync-server` | microservice | active | yes. PostgreSQL holds canvases (ADR-0103), phase, notes (ADR-0102), access (ADR-0099, ADR-0110), agent tokens (ADR-0086, ADR-0100, ADR-0130), history (ADR-0088, ADR-0105), and tutorial progress (ADR-0045, ADR-0081, ADR-0108, ADR-0109). It also holds board snapshots (ADR-0210), the restore epoch (ADR-0214), and board files (ADR-0252). Memory holds presence (ADR-0114, ADR-0134), chat numbers (ADR-0213), progress-write counts (ADR-0049), history queues. REST writes allow 8,192 bytes (ADR-0029), Yjs messages 16 MiB (ADR-0087). Failures log codes (ADR-0052, ADR-0121). `/health` refuses other methods (ADR-0128). Streams refuse late clients and URL tokens (ADR-0145, ADR-0157). Writes recheck access (ADR-0149). Awareness holds heartbeats only (ADR-0150). Memory counts calls (ADR-0151, ADR-0161). Oversized uploads drain (ADR-0159). Proximity runs voice and chat (ADR-0213). Invites email (ADR-0232, ADR-0233). | [purpose](../src/sync-server/docs/purpose.md) |
| `canvas-web` | microfrontend | active | yes, IndexedDB canvas copies (ADR-0120, ADR-0124) and tutorial progress, the grid snap choice, and the minimap choice in `localStorage` (ADR-0050, ADR-0245, ADR-0247). Chat rows, drafts, and undo stay in memory (ADR-0053, ADR-0056, ADR-0076, ADR-0078, ADR-0096). So do edit forms, view (ADR-0101), History, Share panel, user menu (ADR-0113), exports, touches, link state (ADR-0059 to ADR-0073, ADR-0089, ADR-0093, ADR-0095, ADR-0146, ADR-0238). Usability guard (ADR-0140). nginx release and page headers (ADR-0154, ADR-0155). | [purpose](../src/canvas-web/docs/purpose.md) |
| `e2e` | component-pack | active | yes, the performance baseline | [purpose](../src/e2e/docs/purpose.md) |
| `agent-mcp` | component-pack | active | no | [purpose](../src/agent-mcp/docs/purpose.md) |

The `deploy/keycloak/` realm is not a component.

Each component keeps `component.yml` and `docs/` under `src/{component-id}/`.

## Test suites

| Package | Kind | Covers |
|---------|------|--------|
| `src/e2e` | Playwright end-to-end suite | `sync-server` and `canvas-web` in three engines, from sharing and edits to presence, history, chat, and voice. Seven tests cover the tutorial, phases, and notes. Two check keyboard access and run `@axe-core/playwright`. `agent-mcp.spec.ts` adds an agent. Vitest checks Compose (ADR-0152), coturn (ADR-0153), and server files (ADR-0166 to ADR-0168, ADR-0213). It checks engines, coverage, host, doc limits, and baseline (ADR-0057, ADR-0075, ADR-0116 to ADR-0119, ADR-0136 to ADR-0138, ADR-0143, ADR-0162). One checks settings (ADR-0163). Three rehearsals run `deploy/server` (ADR-0165, ADR-0217, ADR-0227). |
| `src/e2e` | Performance suites | `pnpm perf:gpu` on MacBook GPUs. `pnpm perf:ci` checks the baseline and 200-ms gate. CI compares frame time with the base commit (ADR-0027, ADR-0033). `pnpm perf:load` loads a canvas. |
| `src/e2e` | Server rehearsals | `pnpm rehearse`, `pnpm rehearse:joint`, and `pnpm rehearse:ops` run the files of `deploy/server` with Docker. The last updates, rolls back, and times a rebuild (ADR-0164, ADR-0217, ADR-0226, ADR-0227) |
| `src/agent-mcp` | Vitest suite | Config, docs, feed, renewal, timeouts, tools (ADR-0030, ADR-0034, ADR-0141, ADR-0048, ADR-0051, ADR-0074, ADR-0079, ADR-0090, ADR-0094, ADR-0097, ADR-0106, ADR-0111, ADR-0123, ADR-0125, ADR-0126, ADR-0131, ADR-0133, ADR-0147, ADR-0156) |

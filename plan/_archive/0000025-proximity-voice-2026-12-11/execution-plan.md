# Execution Plan - Proximity voice

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000025-proximity-voice
**Version:** 0.16.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-voice-range.md](requirements/req-001-voice-range.md) | Shared range rules pick the peers a browser links to |
| [req-002-voice-signalling.md](requirements/req-002-voice-signalling.md) | A voice roster in memory and a signal relay over stateless messages |
| [req-003-ice-servers.md](requirements/req-003-ice-servers.md) | A person-only ICE route with a 1-hour TURN credential, and coturn in Compose |
| [req-004-voice-panel.md](requirements/req-004-voice-panel.md) | A voice panel and a WebRTC peer manager in the browser |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Performance | Two near browsers on one machine reach the WebRTC `connected` state | within 10 s of the second join | REQ-004 AC-2 Playwright test |
| NFR-002 | Security | Voice messages per connection in 10 s | 100. The server drops the rest. | REQ-002 AC-3 integration test |
| NFR-003 | Security | Size of one signal | 16 KiB or less as JSON | REQ-002 AC-3 integration test |
| NFR-004 | Scalability | People in voice per canvas | 50. The 51st gets `voice-full`. | REQ-002 AC-3 integration test |
| NFR-005 | Privacy | Signal bodies, points, or the TURN secret in logs and responses | 0 over every case | Log and response scans in REQ-002 AC-3 and REQ-003 AC-3 |
| NFR-006 | Accessibility | Serious or critical axe-core issues with the voice panel open | 0 | REQ-004 Playwright test with axe-core |
| NFR-007 | Compatibility | Existing routes, pushes, and suites | unchanged | The full suite |

## API Summary

The full contract is in `src/sync-server/docs/openapi.yaml`, written in P1.

| Method | Path | Description | Feature |
|--------|------|-------------|---------|
| GET | /api/v1/canvases/{canvasId}/voice/ice-servers | 200 `IceServerList { iceServers, ttl }`. Persons only. An agent token gets 403 `forbidden`. | 0000025-proximity-voice |

Stateless messages from a browser on its Hocuspocus connection:

| Message | Effect |
|---------|--------|
| `{ "type": "voice-join", "x", "y" }` | Joins the roster with a new peer id |
| `{ "type": "voice-move", "x", "y" }` | Updates the view centre |
| `{ "type": "voice-leave" }` | Leaves the roster |
| `{ "type": "voice-signal", "to", "signal" }` | Relays a signal to one peer |

Stateless pushes from the server:

| Message | When |
|---------|------|
| `{ "type": "voice-roster", "self", "peers" }` | The roster of the canvas changes. Only connections in voice get it. |
| `{ "type": "voice-signal", "from", "signal" }` | A peer sends a signal to this connection |
| `{ "type": "voice-error", "error" }` | A join fails with `voice-full` or `voice-refused` |

## Data Model Summary

No table changes. `src/sync-server/docs/data-contract.md` gains the in-memory voice roster.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Voice roster entry, in memory | sync-server | `peerId`, `name`, `x`, `y`, and the connection | One per connection in voice. At most 50 per canvas. Lost at close or restart. |
| Voice message window, in memory | sync-server | message times in the last 10 s | One per connection |

## Component Interactions

```mermaid
flowchart LR
  Browser[canvas-web] -- "voice-join, move, leave, signal" --> Hocus[Hocuspocus connection]
  Hocus -- "onStateless" --> Roster[sync-server voice roster]
  Roster -- "voice-roster, voice-signal, voice-error" --> Browser
  Browser -- "GET /voice/ice-servers" --> API[sync-server REST]
  Browser -- "range choice" --> Model[board-model voice rules]
  Browser -- "WebRTC audio" --> Peer[near browser]
  Browser -. "relay when needed" .-> TURN[coturn]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change: board-model exports voice rules | none found. No test lists the board-model exports. | U1 |
| Public interface change: route `GET /voice/ice-servers` | `src/sync-server/test/canvas-api.test.ts:674` probes every spec path through `CANVAS_API_ROUTES`, so U4 adds the route. `canvas-api.test.ts:700` checks each route against `docs/agent-api.md`, so U4 lists it there. | U4 |
| Public interface change: `createSyncServer` gains `turn` options, and `main.ts` reads `TURN_URLS` and `TURN_SECRET` | `src/sync-server/test/main.test.ts` starts `main.ts` with a fixed env. No case sets the TURN variables, so the old cases hold. U4 adds a bad `TURN_URLS` case. | U4 |
| Public interface change: `CanvasPage` gains `voiceApi` | none found. Each page test passes props by name, and the prop is optional. | U5 |
| Output change: stateless voice pushes | `src/canvas-web/test/presence-list.test.tsx` and `chat-panel.test.tsx` call `parseStatelessMessage`. Their cases keep their types. | U5 |
| Output change: toolbar gains a **Voice** button | `src/canvas-web/test/canvas-page.test.tsx` queries buttons by name. `src/e2e/tests/keyboard.spec.ts:23` allows 80 Tab presses, which covers one more stop. | U5 |
| Output change: `docker-compose.yml` gains a `coturn` service and sync server variables | `src/e2e/auth/realm.test.ts:82-87` checks the sync server variables by `toContain`, so new lines keep it green. U4 adds the coturn check there. | U4 |
| Output change: `docs/`, `README.md`, `product.yml` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. | U7 |
| Schema change | none. The run adds no table. | none |
| Path move | none. The run moves no file. | none |
| Workflow job or step edit | none. The `compose` job in `ci.yml` runs `docker compose up -d --wait`, which starts coturn with no edit. | none |
| New test file: board-model and sync-server Vitest files | Each `vitest.config.ts` includes `test/**/*.test.ts`. | U1, U2, U3, U4 |
| New test file: canvas-web Vitest files | `src/canvas-web/vite.config.ts` includes `test/**/*.test.tsx` and `test/**/*.test.ts`. | U5 |
| New test file: `src/e2e/tests/voice.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. `pnpm test:e2e` in `ci.yml` picks it up. | U6 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `676fb02`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/board-model/src/voice.ts` | new | U1 |
| `src/board-model/src/index.ts` | 676fb02 | U1 |
| `src/board-model/test/voice.test.ts` | new | U1 |
| `src/sync-server/src/voice.ts` | new | U2 |
| `src/sync-server/test/voice-roster.test.ts` | new | U2 |
| `src/sync-server/src/index.ts` | 676fb02 | U3 |
| `src/sync-server/test/voice-signalling.test.ts` | new | U3 |
| `src/sync-server/src/iceServers.ts` | new | U4 |
| `src/sync-server/src/canvasApi.ts` | 676fb02 | U4 |
| `src/sync-server/src/main.ts` | d006896 | U4 |
| `src/sync-server/test/ice-servers.test.ts` | new | U4 |
| `src/sync-server/test/main.test.ts` | d006896 | U4 |
| `docs/agent-api.md` | 676fb02 | U4 |
| `docs/manifest/agent-api.md.yml` | 676fb02 | U4 |
| `docker-compose.yml` | d006896 | U4 |
| `src/e2e/auth/realm.test.ts` | d006896 | U4 |
| `src/canvas-web/src/session.ts` | 676fb02 | U5 |
| `src/canvas-web/src/voiceApi.ts` | new | U5 |
| `src/canvas-web/src/voice.ts` | new | U5 |
| `src/canvas-web/src/VoicePanel.tsx` | new | U5 |
| `src/canvas-web/src/CanvasPage.tsx` | 676fb02 | U5 |
| `src/canvas-web/src/main.tsx` | 676fb02 | U5 |
| `src/canvas-web/src/styles.css` | 676fb02 | U5 |
| `src/canvas-web/test/voice-manager.test.ts` | new | U5 |
| `src/canvas-web/test/voice-panel.test.tsx` | new | U5 |
| `src/e2e/tests/voice.spec.ts` | new | U6 |
| `README.md` | 676fb02 | U7 |
| `docs/architecture-overview.md` | 676fb02 | U7 |
| `docs/api-index.md` | 676fb02 | U7 |
| `docs/component-registry.md` | 676fb02 | U7 |
| `docs/dependency-graph.md` | 676fb02 | U7 |
| `src/board-model/component.yml` | 676fb02 | U7 |
| `src/board-model/docs/interface-contract.md` | 676fb02 | U7 |
| `src/board-model/docs/test-coverage.md` | 676fb02 | U7 |
| `src/sync-server/component.yml` | 676fb02 | U7 |
| `src/sync-server/docs/data-contract.md` | 676fb02 | U7 |
| `src/sync-server/docs/interface-contract.md` | 676fb02 | U7 |
| `src/sync-server/docs/test-coverage.md` | 676fb02 | U7 |
| `src/canvas-web/component.yml` | 676fb02 | U7 |
| `src/canvas-web/docs/interface-contract.md` | 676fb02 | U7 |
| `src/canvas-web/docs/test-coverage.md` | 676fb02 | U7 |
| `src/e2e/component.yml` | 676fb02 | U7 |
| `src/e2e/docs/test-coverage.md` | 676fb02 | U7 |
| `product.yml` | 676fb02 | U7 |

`src/sync-server/docs/openapi.yaml` reads `676fb02` on `origin/main`. P1 changed it on this branch, and no unit edits it.

## Units

Each test goes RED before its code goes GREEN.

### U1 - Voice range (board-model, REQ-001 AC-1 to AC-3)

- `src/voice.ts` exports `VOICE_LINK_RADIUS`, `VOICE_DROP_RADIUS`, `MAX_VOICE_LINKS`, `VoicePeerPoint`, `chooseVoiceLinks`, and `isVoiceOfferer`.
- `index.ts` re-exports it.
- `test/voice.test.ts` covers each criterion.

### U2 - Voice roster (sync-server, REQ-002 logic)

- `src/voice.ts` exports `parseVoiceMessage(text)` and `createVoiceRoster({ now, newPeerId })`.
  - `parseVoiceMessage` returns a typed message or a drop reason.
  - The roster handles join, move, leave, signal, and close for one connection key, and returns the pushes to send.
  - It enforces 50 people per canvas, 100 messages per 10 s per connection, and 16 KiB per signal.
- `test/voice-roster.test.ts` covers the rules with a fake clock and fixed peer ids.

### U3 - Signalling wiring (sync-server, REQ-002 AC-1 to AC-3)

- `index.ts` adds the `onStateless` hook. It finds the tracked connection, refuses an agent, and hands the message to the roster.
- It sends each returned push to its connection and logs `voice-dropped` with the canvas id and the reason.
- A connection close calls the roster close.
- `test/voice-signalling.test.ts` covers each criterion through `createSyncServer` with Hocuspocus providers and a captured log.

### U4 - ICE route and coturn (sync-server and Compose, REQ-003 AC-1 to AC-3)

- `src/iceServers.ts` exports `parseTurnConfig(env)` and `iceServersFor(subject, config, now)`.
- `canvasApi.ts` adds the `getIceServers` route for persons only. `createSyncServer` takes a `turn` option. `main.ts` reads `TURN_URLS` and `TURN_SECRET`.
- `docs/agent-api.md` lists the route as persons only.
- `docker-compose.yml` adds the `coturn` service and the sync server variables.
- `realm.test.ts` checks the coturn service. `main.test.ts` checks a bad `TURN_URLS`.
- `test/ice-servers.test.ts` covers each criterion through `createSyncServer`.

### U5 - Voice panel (canvas-web, REQ-004 AC-1 and AC-3)

- `session.ts` parses the voice pushes and adds `onVoice` and `sendVoice`.
- `voiceApi.ts` fetches the ICE servers. `voice.ts` holds the peer manager with injected media and peer factories.
- `VoicePanel.tsx` follows REQ-004. `CanvasPage.tsx` adds the **Voice** button and panel. `main.tsx` builds the voice client. `styles.css` styles the panel.
- `voice-manager.test.ts` covers links, offers, moves, and leave with fake peers. `voice-panel.test.tsx` covers the panel states.

### U6 - Browser test (e2e, REQ-004 AC-2)

- `voice.spec.ts` runs Chromium with fake media devices and the microphone permission.
- Two people with near views and one far join voice. The near two list each other under "Talking with". The far one reads "Nobody nearby in voice".
- axe-core finds no serious or critical issue with the panel open.

### U7 - Living docs

- `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/component-registry.md`, and `docs/dependency-graph.md` describe voice and coturn.
- Each touched component updates its `component.yml`, interface contract, and test coverage. `src/sync-server/docs/data-contract.md` adds the voice roster.
- `product.yml` moves to 0.16.0 in P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/board-model/src/voice.ts`, `src/board-model/src/index.ts`, `src/board-model/test/voice.test.ts` | 1 | Every other unit imports its rules | none |
| U2 | U1 | `src/sync-server/src/voice.ts`, `src/sync-server/test/voice-roster.test.ts` | 2 | none | none |
| U5 | U1 | `src/canvas-web/src/session.ts`, `src/canvas-web/src/voiceApi.ts`, `src/canvas-web/src/voice.ts`, `src/canvas-web/src/VoicePanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/src/main.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/voice-manager.test.ts`, `src/canvas-web/test/voice-panel.test.tsx` | 2 | none | none |
| U3 | U2 | `src/sync-server/src/index.ts`, `src/sync-server/test/voice-signalling.test.ts` | 3 | Needs the U2 roster | none |
| U4 | U3 | `src/sync-server/src/iceServers.ts`, `src/sync-server/src/canvasApi.ts`, `src/sync-server/src/main.ts`, `src/sync-server/test/ice-servers.test.ts`, `src/sync-server/test/main.test.ts`, `docs/agent-api.md`, `docs/manifest/agent-api.md.yml`, `docker-compose.yml`, `src/e2e/auth/realm.test.ts` | 4 | U3 and U4 both edit `src/sync-server/src/index.ts` | none |
| U6 | U4, U5 | `src/e2e/tests/voice.spec.ts` | 5 | none | port:1234, port:5173, port:8080 |
| U7 | U4, U5 | `README.md`, `docs/architecture-overview.md`, `docs/api-index.md`, `docs/component-registry.md`, `docs/dependency-graph.md`, `src/board-model/component.yml`, `src/board-model/docs/interface-contract.md`, `src/board-model/docs/test-coverage.md`, `src/sync-server/component.yml`, `src/sync-server/docs/data-contract.md`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 5 | none | none |

- `pnpm-lock.yaml`: no unit changes it, as the run adds no library.
- U5 codes against `openapi.yaml` and the message table above. Its tests use fakes, so they need no U3 or U4 code at write time.
- Ports: the Vitest suites start servers on port 0. Only U6 binds ports 1234, 5173, and 8080.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | A mesh of at most 6 links per browser carries a near group | A later row adds a media server |
| A-002 | Host candidates link two browsers on one CI runner with no TURN | The e2e spec starts coturn |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

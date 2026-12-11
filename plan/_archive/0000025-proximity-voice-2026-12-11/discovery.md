---
title: "Discovery - 0000025-proximity-voice"
summary: "Raw findings before the self-check for proximity voice."
---
# Discovery - 0000025-proximity-voice

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000024 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `676fb02` after PR #23 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.15.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`, so the budget is 14 points.
- The roadmap row asks for voice between collaborators near each other on the canvas, over WebRTC.
- The north star lists the voice stack: WebRTC between browsers, signalling through the sync server, and coturn in Docker Compose. The human added it on 2026-12-11.
- ADR-0035 put the near radius, `CHAT_RADIUS` of 1,000 canvas units, in `board-model` (`src/board-model/src/chat.ts`).
- `SceneNavigation.viewCentre()` gives the canvas point at the centre of a browser's view (0000024).
- The sync server pushes stateless messages to each connection of a canvas (`src/sync-server/src/index.ts:233-264`). It handles no stateless message from a client yet. Hocuspocus 4.10 offers an `onStateless` hook with the sending connection.
- Each tracked connection holds its canvas id, subject, and connection, and the context holds the kind, the verified name, and the role.
- The browser opens one Hocuspocus provider per page (`src/canvas-web/src/session.ts`). The provider can send stateless messages.
- `docker-compose.yml` runs PostgreSQL, Keycloak, the sync server, and the canvas page. It holds local defaults such as `${POSTGRES_PASSWORD:-eventstorming}`.
- The CI `compose` job runs `docker compose up -d --wait`, so each service must start and stay up.
- The `coturn/coturn` image comes from Docker Hub, which this environment reaches.
- Agents hold no audio device. No MCP tool needs voice.
- Constraining ADRs: ADR-0013, ADR-0019, ADR-0023, and ADR-0035.
- Backlog: pull in 0000025, the source of this row. No other entry is open.
- Repo instructions: none.

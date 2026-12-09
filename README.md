# Event Storming Canvas

A real-time EventStorming canvas. The goal is a canvas where humans and agents map how a system works, its technology, and its pain points. This version lets people in several browsers add, edit, move, and delete EventStorming stickies on one shared canvas. The method follows [eventstorming.com](https://www.eventstorming.com/).

## Run locally

Start Docker, then run one command from the repository root:

```sh
docker compose up --build
```

- Canvas page: <http://localhost:5173>
- Sync server health: <http://localhost:1234/health>

Compose binds both ports to `127.0.0.1`, so other machines can't reach them.

Open the canvas page in two browser windows on the same `/c/{canvas-id}` URL. A sticky that one window adds appears in the other.

## Sticky kinds

The kinds follow the DDD Crew legend (ADR-0006). Each sticky shows its kind name above its text, so colour is never the only cue.

| Kind | Colour | Size (px) |
|------|--------|-----------|
| Domain event | orange `#ff9f1c` | 160 by 100 |
| Command | blue `#4fa3f7` | 160 by 100 |
| Actor | yellow `#fff275` | 100 by 80 |
| Policy | lilac `#c9a7eb` | 220 by 100 |
| Read model | green `#8fd694` | 160 by 100 |
| External system | pink `#f7a1c4` | 220 by 100 |
| Aggregate | pale yellow `#fff5b1` | 220 by 160 |
| Hotspot | neon pink `#ff3d9a` | 120 by 120, drawn as a diamond |

- **Add:** pick a kind in the palette, type the text, and select "Add sticky".
- **Edit:** select "Edit" next to a sticky in the list. Change the kind, the text, or the x and y position, then save.
- **Move:** drag the sticky on the canvas, or set x and y in the edit form.
- **Delete:** select "Delete" next to a sticky in the list.

Stickies from an older canvas with no kind show as domain events.

## Develop

Use Node.js 22.12 or later and pnpm 10.

```sh
pnpm install
pnpm --filter @event-storming/sync-server start
pnpm --filter @event-storming/canvas-web dev
```

| Command | What it runs |
|---------|--------------|
| `pnpm lint` | ESLint over the workspace |
| `pnpm typecheck` | TypeScript checks in every package |
| `pnpm test` | Vitest unit and integration tests |
| `pnpm test:e2e` | Playwright end-to-end tests with two clients |

## Layout

| Path | Component |
|------|-----------|
| `src/board-model` | Canvas document schema and sticky operations |
| `src/sync-server` | Hocuspocus sync server |
| `src/canvas-web` | React and PixiJS canvas page |
| `src/e2e` | Playwright end-to-end tests |

Architecture decisions live in `docs/adr/`. The roadmap lives in `plan/roadmap.md`.

## Limits in this version

- Canvases live in server memory. A server restart loses them.
- The sync server has no sign-in. Run it on a trusted machine only.

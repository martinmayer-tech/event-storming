# Event Storming Canvas

A real-time EventStorming canvas. The goal is a canvas where humans and agents map how a system works, its technology, and its pain points. This version lets people in several browsers add stickies to one shared canvas. The method follows [eventstorming.com](https://www.eventstorming.com/).

## Run locally

Start Docker, then run one command from the repository root:

```sh
docker compose up --build
```

- Canvas page: <http://localhost:5173>
- Sync server health: <http://localhost:1234/health>

Compose binds both ports to `127.0.0.1`, so other machines can't reach them.

Open the canvas page in two browser windows on the same `/c/{canvas-id}` URL. A sticky that one window adds appears in the other.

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

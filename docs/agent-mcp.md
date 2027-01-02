# MCP Server

This page explains how an agent in an MCP host builds, reads, and follows boards through the Event Storming MCP server.

## Overview

The package `@event-storming/agent-mcp` serves the Model Context Protocol (MCP) over stdio. An MCP host, such as a desktop assistant or an agent framework, starts it as a child process.

- The server reports the name `event-storming` to the host.
- One process works on one board at a time with one token. A team token can create boards and switch between them (ADR-0194).
- Each tool calls the agent REST API of the sync server. [`agent-api.md`](agent-api.md) explains those routes.
- The process holds the canvas event stream open and keeps the latest sticky changes for `get_changes`.
- Every write passes through the sync server update check, as a write from any other client does.

The server speaks stdio only. It opens no port.

## Install and start

Use Node.js 22.12 or later and pnpm 10. Install the workspace from the repository root:

```sh
pnpm install
```

Start the server from the repository root:

```sh
EVENT_STORMING_CANVAS=team-board EVENT_STORMING_TOKEN='esa_...' \
  node src/agent-mcp/bin/event-storming-mcp.mjs
```

The package also declares the bin `event-storming-mcp`. A workspace package that depends on `@event-storming/agent-mcp` gets it in its `node_modules/.bin` folder.

The bin loads the `tsx` loader and runs `src/agent-mcp/src/main.ts`. No build step runs first.

The process then waits for MCP messages on stdin. In normal use the MCP host starts it. The process stops with exit code 0 when stdin ends, or on `SIGINT` or `SIGTERM`.

## Configuration

The process reads its environment variables once at start.

| Variable | Default | Rule |
|----------|---------|------|
| `EVENT_STORMING_URL` | `http://localhost:1234` | The web address of the app or its sync server, with or without a scheme. [Addresses](#addresses) shows each form (ADR-0196). Plain `http` works for `localhost`, `127.0.0.1`, or `[::1]` only. No `?`, `#`, or user info (ADR-0131). |
| `EVENT_STORMING_CANVAS` | none | The canvas id to open at start. It must match `^[a-z0-9-]{1,64}$`. Leave it out with a team token, which opens or creates a board through the tools (ADR-0194). |
| `EVENT_STORMING_TOKEN` | none, required | An agent token, or an OpenID Connect access token of a member. It holds 1 to 8,192 visible ASCII characters, with no space. |
| `EVENT_STORMING_OIDC_ISSUER` | none | The issuer URL of the OpenID Connect provider. It needs a scheme and follows the `EVENT_STORMING_URL` rule. Give the final address, because the process follows no redirect (ADR-0156). |
| `EVENT_STORMING_OIDC_CLIENT_ID` | none | The public client that issued the refresh token, such as the web app client. |
| `EVENT_STORMING_REFRESH_TOKEN` | none | The refresh token that goes with `EVENT_STORMING_TOKEN`. It follows the token rule. |

A missing or bad value stops the process with exit code 1 before it reads stdin. The one stderr line names the variable and the problem, such as `EVENT_STORMING_CANVAS is invalid`. The line never holds the value. The process loads no MCP SDK or server module before this check, so it exits fast (ADR-0048).

Token renewal needs all three renewal variables. Set all three or none. With them, the process renews an OpenID Connect access token 60 s before it expires (ADR-0034). A token that lives 120 s or less renews once half its life has passed (ADR-0141). It posts the refresh token grant to the issuer's token endpoint. After a 401 `invalid-token` reply or a 4401 close, it renews once and tries again. An agent token needs none of these variables. It lasts 7 days by default, 12 months at most (ADR-0197). See [Token expiry](#token-expiry).

The token role applies to every tool. A viewer token reads, and each write gets `403 read-only`. The owner issues agent tokens in the **Agents** section of the **Share** panel. [Get a token](agent-api.md#get-a-token) explains the steps.

To work on a second canvas with a board token, start a second process with its own canvas id and token. A team token switches boards with `open_board`.

With no open board, every board tool answers `400 no-board`. Call `create_board`, `list_boards`, or `open_board` first.

## Addresses

Set `EVENT_STORMING_URL` to the address you open in the browser. You may leave out `https://`. A bare `localhost` or `127.0.0.1` means `http`, and any other bare host means `https`. An explicit `http://` works for those local hosts only.

At start the process finds the sync server in three steps (ADR-0196):

1. If the address answers the sync server's `/health` route, the process uses it as it is.
2. Otherwise the process reads `/.well-known/event-storming.json` from the address. The web app serves this file, and it names the sync server.
3. Otherwise the process tries `sync.` plus the host.

If all three fail, the process exits with code 1 and names each address it tried. A `sync.` address still works, so an older config needs no change.

These forms all work for an app at `event-storming.domain.com`, and for a local copy:

| You set | The process uses |
|---------|------------------|
| `event-storming.domain.com` | `https://sync.event-storming.domain.com` |
| `sync.event-storming.domain.com` | `https://sync.event-storming.domain.com` |
| `https://event-storming.domain.com` | `https://sync.event-storming.domain.com` |
| `https://sync.event-storming.domain.com` | `https://sync.event-storming.domain.com` |
| `localhost:1234` | `http://localhost:1234` |
| `127.0.0.1:1234` | `http://127.0.0.1:1234` |
| `http://localhost:1234` | `http://localhost:1234` |
| `localhost:5173` | `http://localhost:1234`, from the web dev server's discovery file |

The discovery file may name only the same host or one of its subdomains. The process refuses a file that points elsewhere, so your token never leaves your app's domain. The health and discovery requests never carry the token.

## Team tokens

A team token belongs to the team, not to one board (ADR-0194). Team Owners and Admins issue it on the **Agent tokens** page of the admin centre, at `/team/agent-tokens`:

1. Open **Team** from your menu, then **Agent tokens**.
2. Under **Create a team token**, fill in **Agent token name**. The agent's stickies read "Agent: " and this name on the board.
3. Choose the **Token permission**. Pick **Editor**, as a viewer token cannot create boards.
4. Choose **Ends after**, from 6 hours to 12 months. The default is 7 days. See [Token expiry](#token-expiry).
5. Select **Create team token**, then copy the token. It shows once.

A board token belongs to one board, so `list_boards` and `create_board` refuse it with 403 `team-token-required` (ADR-0197). The tool error adds a hint that names the team token and the **Agent tokens** page.

A team token creates boards with `create_board`. The person who issued it owns each board, and the token works there with its own permission. It reaches no other board, and it never holds owner rights, so it cannot share a board or issue tokens.

The **Agent tokens** page lists every agent token of the team, board tokens and team tokens, with the board, permission, issuer, and end date. Owners and Admins revoke any of them there. A revoked token loses every open connection within a second. Removing a person from the team revokes the tokens they issued.

## Token expiry

Every agent token ends after a set time (ADR-0197). Board tokens in the **Share** panel and team tokens on the **Agent tokens** page both offer the same **Ends after** choices:

- 6 hours, 12 hours, 1 day, 3 days, 7 days, or 14 days
- 30 days, 60 days, or 90 days
- 6 months or 12 months

The default is 7 days. Choose the shortest time that covers the work. If a token leaks, anyone who holds it can use it until it ends or someone revokes it.

- If you choose 60 or 90 days, a caution note asks you to revoke the token when the work ends.
- If you choose 6 or 12 months, a warning appears under the choice, and screen readers announce it.

Each token list shows the time left, such as "ends in 5 hours". The **Agent tokens** page marks each token with more than 90 days left. Revoke a token as soon as its work ends.

Through the REST API, send `expiresIn` with a named choice such as `"7d"` or `"6mo"`, or `expiresInHours` from 6 to 8760. The older `expiresInDays` field still works. See the [agent API reference](agent-api.md#token-routes).

### Status, rotation, and renewal

Both token lists show expired tokens beside active ones for 90 days (ADR-0211). Each token carries a status badge: **Active**, **Expiring soon** in its last 48 hours, or **Expired**. An expired token shows the date it ended, so a person sees why its agent gets `401 invalid-token`.

- An active token offers **Rotate** and **Revoke**. Rotate issues a fresh secret with the same name, permission, and boards, and the old secret stops at once.
- An expired token offers **Regenerate** and **Remove**. Regenerate issues a fresh secret with the same settings and asks for another expiry. Remove clears the token from the list.
- Both show the fresh secret once. Copy it into the agent's MCP settings, then restart the agent.

The same rules apply to board tokens in the **Share** panel and to every token on the **Agent tokens** page. Through the REST API, see [Rotate or regenerate a token](agent-api.md#rotate-or-regenerate-a-token).

## Agent batches

`add_stickies` builds a whole flow in one call: up to 200 stickies, 20 lanes, 50 frames, and 400 connectors. They land as one batch of finished work, with the agent as author and no review step (ADR-0197). A short notice names the agent and its batch, then fades. The **History** panel lists each batch under **Agent batches**. A person with edit rights selects **Undo** to remove a whole batch as one step. After **Undo**, one press of Ctrl+Z or Cmd+Z brings the batch back.

The body takes `stickies`, `lanes`, `frames`, and `connectors`, each optional, and needs at least one object:

- A sticky takes the `add_sticky` fields, with `x` and `y` optional. It also takes a `key`, a `lane`, an `event` index, and the deprecated `pivotalLabel`.
- A `key` is 1 to 64 letters, digits, dots, colons, dashes, or underscores, unique in the call. Frames and connectors of the same call name stickies by key.
- A lane takes a `key`, a `name`, and an optional `y` and `height`. With no `y`, the lane stacks below the lanes on the board.
- A sticky's `lane` names a lane key of the call, or the name of a lane on the board. An unknown lane gets `400 invalid-batch`.
- A frame takes a `name` with `x` and `y`, or `around`, a list of sticky keys. A frame with `around` grows to hold those stickies.
- A connector takes `from` and `to`. Each end is a sticky key of the call or the id of a sticky on the board.
- `pivotal: true` marks a domain event pivotal. The deprecated `pivotalLabel` does the same, and its text goes nowhere (ADR-0198).

With the default `timeline` layout, each lane is a row. Events take one column each in the order given, after the rightmost event on the board. The layout packs the wall with 8 pixel gaps and small offsets (ADR-0200). A sticky with `event` set to the index of an earlier event sits in that event's column, a pivotal one too (ADR-0204). Actors and external systems stack above their event, and every other kind below it. The stored sticky keeps its event's id (ADR-0202). A glossary sticky with no lane and no event goes in a row below the whole flow. Give `layout: "none"` and an `x` and `y` for each sticky to place them yourself.

The result is `{ batch, count, stickies, lanes, frames, connectors }`. Each sticky, lane, and frame gives back its `key`.

Each 20 stickies of a batch count as one write against the rate limit, and the board's sticky cap holds.

`arrange_board` tidies the whole board on a strict grid with 16 pixel gaps and no overlap, as **Tidy up** does in the app. Call it only when people ask for a tidy board. It sends `POST` to `/api/v1/canvases/{canvasId}/arrange` and returns `{ moved, lanes, frames, batch }`. The tidy lands as one batch, so a person undoes it as one step from the **History** panel (ADR-0202). With nothing to move, it returns no `batch`.

## Pivotal events and phases

A pivotal event is one of the 4 or 5 most significant domain events. It marks where the business moves to its next phase. A phase is the unnamed span between two pivotal events (ADR-0198). Each pivotal event draws a dashed dark grey line across the whole board, and the **Pivotal events** panel lists them by their own text (ADR-0199). For named groupings, use lanes, labels, or frames.

- Mark a real event the group named. Never invent an event only to mark a phase.
- `update_sticky` with `pivotal: true` marks an event, and `pivotal: false` clears the mark.
- `add_pivotal_event` adds a pivotal event the board lacks, `after` an event id, at an `x`, or after the rightmost event. After an event, it takes a free column that no lane uses, and later stickies move right to make room. The event and the moves land as one batch (ADR-0202).
- Deprecated: `set_pivotal_label`, and the `label` and `pivotalLabel` fields. A string marks the event pivotal, and the board stores no text. A `null` changes nothing.

The summary lists the pivotal events, then the phases between them:

```text
Board: "Ferry bookings" (format: big-picture)
...
Pivotal events, left to right: 2
  - 00000002 "Payment taken"
  - 00000005 "Ferry departed"
Phases between pivotal events: 3
  - before "Payment taken"
  - "Payment taken" to "Ferry departed"
  - after "Ferry departed"
```

## Connect Claude Code

Get a team token first, as [Team tokens](#team-tokens) explains. Clone this repository on your computer and run `pnpm install` in it. Then add the server to Claude Code with your own domain and token:

```sh
claude mcp add event-storming --scope local \
  -e EVENT_STORMING_URL=events.example.com \
  -e EVENT_STORMING_TOKEN=esa_... \
  -- node /path/to/event-storming/src/agent-mcp/bin/event-storming-mcp.mjs
```

- `EVENT_STORMING_URL` is the web address of the deployed app, as your browser shows it. The process finds the sync server itself, as [Addresses](#addresses) explains.
- `--scope local` keeps the token in your own Claude Code settings. Never use `--scope project` with a real token, as that writes it to a file in the repository.
- Leave `EVENT_STORMING_CANVAS` out. The session creates or opens a board through the tools.

With a board token, add the board id from the board's address, and the session opens that board at start:

```sh
claude mcp add event-storming --scope local \
  -e EVENT_STORMING_URL=events.example.com \
  -e EVENT_STORMING_CANVAS=checkout \
  -e EVENT_STORMING_TOKEN=esa_... \
  -- node /path/to/event-storming/src/agent-mcp/bin/event-storming-mcp.mjs
```

Start Claude Code and run `/mcp` to check that `event-storming` shows as connected. Then ask for a board, for example "Create a board called Checkout and seed a Big Picture timeline". The session calls `create_board`, then the `seed_timeline` prompt guides `add_stickies`. Open the board in the app to see each batch, and undo one from the **History** panel if you need to.

## Connect Claude Desktop

Open **Settings**, then **Developer**, then **Edit Config** in Claude Desktop. Add the server to `claude_desktop_config.json` with your own domain and token, then restart Claude Desktop:

```json
{
  "mcpServers": {
    "event-storming": {
      "command": "node",
      "args": ["/path/to/event-storming/src/agent-mcp/bin/event-storming-mcp.mjs"],
      "env": {
        "EVENT_STORMING_URL": "events.example.com",
        "EVENT_STORMING_TOKEN": "esa_..."
      }
    }
  }
}
```

Claude Desktop needs Node.js 22.12 or later on its path. The prompts show in the attachment menu, and the resources show beside them.

## MCP host config

Most MCP hosts read a JSON file with an `mcpServers` object, as [Connect Claude Desktop](#connect-claude-desktop) shows. Put the absolute path of your clone in `args`. Put the real token in `env`, or let the host read it from a secret store. With a board token, add `EVENT_STORMING_CANVAS` with the board id to `env`. For a local copy, set `EVENT_STORMING_URL` to `localhost:5173` or `localhost:1234`.

Never commit a file that holds a real token.

## Tools

The server lists 63 tools. Each tool input holds a JSON Schema that the host shows to the model.

| Tool | Input | Output | Route |
|------|-------|--------|-------|
| `list_stickies` | `{ kind? }` | `{ stickies }`, every sticky of the kind, or every sticky, sorted by creation time, then by id | `GET /api/v1/canvases/{canvasId}/stickies` |
| `get_sticky` | `{ id }` | One sticky | `GET /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `add_sticky` | `{ text, kind?, note?, pivotal?, validated?, resolved?, rephrase?, tags?, x, y }` | The stored sticky with its `id` and `createdAt` | `POST /api/v1/canvases/{canvasId}/stickies` |
| `update_sticky` | `{ id, text?, kind?, note?, pivotal?, pivotalLabel?, validated?, resolved?, rephrase?, tags?, x?, y? }` with at least one field to change. Deprecated: `pivotalLabel`. | The sticky after the edit | `PATCH /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `delete_sticky` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `export_canvas` | none | The canvas file, format version 2, with the workshop format in `workshopFormat` | `GET /api/v1/canvases/{canvasId}/export` |
| `import_canvas` | `{ file }`, a canvas file object of at most 5 MiB as JSON text | `{ imported, skipped }` | `POST /api/v1/canvases/{canvasId}/import` |
| `get_changes` | `{ after?, waitMs? }` | `{ events, cursor, gap }` | none, it reads the change buffer |
| `list_presence` | none | `{ actors }`, each with `kind`, `id`, `name`, and `lastSeenAt` | `GET /api/v1/canvases/{canvasId}/presence` |
| `get_history` | `{ before?, limit? }` | `{ entries, next }`, newest first | `GET /api/v1/canvases/{canvasId}/history` |
| `get_format` | none | `{ format }` | `GET /api/v1/canvases/{canvasId}/format` |
| `set_format` | `{ format }` | `{ format }` after the change | `PUT /api/v1/canvases/{canvasId}/format` |
| `get_phase` | none. Deprecated: use `get_format`. | `{ phase }` | `GET /api/v1/canvases/{canvasId}/phase` |
| `set_phase` | `{ phase }`. Deprecated: use `set_format`. | `{ phase }` after the change | `PUT /api/v1/canvases/{canvasId}/phase` |
| `get_canvas_name` | none | `{ name }` | `GET /api/v1/canvases/{canvasId}/name` |
| `set_canvas_name` | `{ name }` | `{ name }` as stored | `PUT /api/v1/canvases/{canvasId}/name` |
| `send_chat` | `{ text, x, y }` | The stored message | `POST /api/v1/canvases/{canvasId}/chat` |
| `read_chat` | `{ after?, x?, y? }` | `{ messages, cursor }`, oldest first | `GET /api/v1/canvases/{canvasId}/chat` |
| `list_conversations` | none | `{ conversations }`, each with its members and `unread` | `GET /api/v1/canvases/{canvasId}/conversations` |
| `list_chat_people` | none | `{ people }`, everyone else with access, by name | `GET /api/v1/canvases/{canvasId}/conversations/people` |
| `open_direct_conversation` | `{ with }` | The direct conversation | `POST /api/v1/canvases/{canvasId}/conversations/direct` |
| `read_conversation` | `{ conversation_id, after? }` | `{ messages, cursor }`, oldest first | `GET /api/v1/canvases/{canvasId}/conversations/{conversationId}/messages` |
| `send_conversation_message` | `{ conversation_id, text }` | The stored message | `POST /api/v1/canvases/{canvasId}/conversations/{conversationId}/messages` |
| `mark_conversation_read` | `{ conversation_id, seq }` | `{ read }` | `PUT /api/v1/canvases/{canvasId}/conversations/{conversationId}/read` |
| `list_lanes` | none | `{ lanes }`, top to bottom | `GET /api/v1/canvases/{canvasId}/lanes` |
| `add_lane` | `{ name, y, height? }` | The stored lane | `POST /api/v1/canvases/{canvasId}/lanes` |
| `update_lane` | `{ id, name?, y?, height? }` | The lane after the edit | `PATCH /api/v1/canvases/{canvasId}/lanes/{laneId}` |
| `delete_lane` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/lanes/{laneId}` |
| `list_frames` | none | `{ frames }`, by creation time | `GET /api/v1/canvases/{canvasId}/frames` |
| `add_frame` | `{ name, x, y, width?, height? }` | The stored frame | `POST /api/v1/canvases/{canvasId}/frames` |
| `update_frame` | `{ id, name?, x?, y?, width?, height? }` | The frame after the edit | `PATCH /api/v1/canvases/{canvasId}/frames/{frameId}` |
| `delete_frame` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/frames/{frameId}` |
| `list_connectors` | none | `{ connectors }`, by creation time | `GET /api/v1/canvases/{canvasId}/connectors` |
| `add_connector` | `{ from, to, style?, arrow?, label? }`, where each end is a sticky or an item | The stored connector | `POST /api/v1/canvases/{canvasId}/connectors` |
| `update_connector` | `{ id, style?, arrow?, label? }` with at least one field | The connector after the edit | `PATCH /api/v1/canvases/{canvasId}/connectors/{connectorId}` |
| `layout_items` | `{ ids, action }`, 2 to 500 sticky or item ids and one of nine layout actions | `{ moved }` | `POST /api/v1/canvases/{canvasId}/layout` |
| `delete_connector` | `{ id }` | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/connectors/{connectorId}` |
| `list_items` | none | `{ items }`, bottom to top by `z` | `GET /api/v1/canvases/{canvasId}/items` |
| `add_item` | `{ type, x?, y?, ... }` with the fields of the type in the `Item` schema. A `topic` with a `parent` grows a mind map and needs no place. Text takes the Markdown of ADR-0251 | The stored item, at its laid-out place | `POST /api/v1/canvases/{canvasId}/items` |
| `update_item` | `{ id, ... }` with at least one field of the item's type, `z`, `color`, or `locked` | The item after the edit | `PATCH /api/v1/canvases/{canvasId}/items/{itemId}` |
| `delete_item` | `{ id }`. A topic's branch goes too | `{ deleted: true, id }` | `DELETE /api/v1/canvases/{canvasId}/items/{itemId}` |
| `search_board` | `{ query?, tag?, limit? }` with a query or a tag | `{ matches, total }`, each match with `kind`, `id`, `field`, `text`, and `box` | `GET /api/v1/canvases/{canvasId}/search` |
| `list_tags` | none | `{ tags }`, each with its count, most used first | `GET /api/v1/canvases/{canvasId}/tags` |
| `upload_file` | `{ data, name, kind, x, y }`, with the bytes as base64, at most 10 MB | `{ file, item }`, the stored file and its image or file item | `POST /api/v1/canvases/{canvasId}/files`, then `POST /items` |
| `add_link` | `{ url, x, y, width? }` | The link item, with the page's title, description, site name, and preview image | `POST /api/v1/canvases/{canvasId}/links` |
| `set_table_cells` | `{ id, edits }`, each edit `{ row, col, text }` | The table after the edit | `PATCH /api/v1/canvases/{canvasId}/items/{itemId}` |
| `add_stickies_from_text` | `{ text, x, y, color? }`, at most 200 lines | `{ items }` | `POST /api/v1/canvases/{canvasId}/items/lines` |
| `get_workshop` | none | `{ step, holdHotspots, timer, narrator, vote, progress }`. Vote results appear only after the facilitator reveals the vote. | `GET /api/v1/canvases/{canvasId}/workshop` |
| `create_board` | `{ name? }` | `{ canvasId, name, role }`, and the board it made opens. Team tokens only. | `POST /api/v1/canvases` |
| `list_boards` | none | `{ boards }`, the boards the team token created, each with its `format` | `GET /api/v1/canvases` |
| `open_board` | `{ canvasId }` | `{ canvasId, name }`, and the board opens | `GET /api/v1/canvases/{canvasId}/name` |
| `add_stickies` | `{ stickies?, lanes?, frames?, connectors?, layout? }`, as [Agent batches](#agent-batches) explains | `{ batch, count, stickies, lanes, frames, connectors }` | `POST /api/v1/canvases/{canvasId}/sticky-batches` |
| `get_board_summary` | `{ ids? }` | `{ summary, server? }`, compact text for the model's context, and the sync server's `{ product, commit }` version when the server names it (ADR-0215) | Several read routes of the open board |
| `add_pivotal_event` | `{ text, label?, after?, x?, y? }`. Deprecated: `label`. | The pivotal domain event it added, with its `batch` and `moved` counts | `POST /api/v1/canvases/{canvasId}/pivotal-events` |
| `set_pivotal_label` | `{ id, label }`. Deprecated: use `update_sticky` with `pivotal: true`. | The sticky, marked pivotal | `PATCH /api/v1/canvases/{canvasId}/stickies/{stickyId}` |
| `arrange_board` | none | `{ moved, lanes, frames, batch? }` | `POST /api/v1/canvases/{canvasId}/arrange` |
| `get_board_image` | `{ area?, id?, ids?, include?, max_size?, snapshot_id? }` | A PNG image item and a text item `{ area, width, height }`, with `snapshot` for a snapshot | `GET /api/v1/canvases/{canvasId}/image`, or `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/image` |
| `get_board_report` | `{ format?, max_chars?, snapshot_id? }` | One text item: the wrap-up report as Markdown or CSV, after a line that marks sticky text as untrusted | `GET /api/v1/canvases/{canvasId}/report`, or `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/report` |
| `save_snapshot` | `{ name? }` | The saved snapshot | `POST /api/v1/canvases/{canvasId}/snapshots` |
| `list_snapshots` | none | `{ snapshots }`, newest first | `GET /api/v1/canvases/{canvasId}/snapshots` |
| `get_snapshot` | `{ snapshot_id }` | `{ snapshot, board }` | `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` |
| `compare_snapshots` | `{ from, to }` | `{ from, to, changes }` | `GET /api/v1/canvases/{canvasId}/snapshots/compare` |
| `delete_snapshot` | `{ snapshot_id }` | `{ deleted }`, the snapshot id | `DELETE /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` |

While a person edits, adds, or drags a sticky in the app, `update_sticky` and `delete_sticky` on it fail with `423 sticky-locked` and the holder's name. The lock ends when they stop, and after 12 s at most if their page goes quiet (ADR-0209).

The input rules mirror the sticky rules of the sync server:

- `id` is a UUID in upper or lower case (ADR-0106).
- `text` holds 0 to 500 UTF-16 code units. A code point above U+FFFF, as in most emoji, counts as 2 (ADR-0097).
- `kind` is one of `domain-event`, `command`, `actor`, `policy`, `read-model`, `external-system`, `aggregate`, `hotspot`, `opportunity`, `value-created`, `value-destroyed` (ADR-0188), `label` (ADR-0190), and `glossary` (ADR-0193). `add_sticky` uses `domain-event` when `kind` is absent. `list_stickies` sends it as the `kind` query.
- `note` holds 0 to 500 UTF-16 code units. An empty `note` stores no note, and on `update_sticky` it clears the note. The flags `pivotal`, `validated`, `resolved`, and `rephrase` are booleans, and `false` clears a flag (ADR-0193).
- The deprecated `pivotalLabel` and `label` take any string, which marks the event pivotal. The text goes nowhere. On `update_sticky` and `set_pivotal_label`, `null` changes nothing (ADR-0198).

Places, names, and paging follow these rules:

- `format`, and the deprecated `phase`, is one of `big-picture`, `process-modelling`, and `software-design`.
- `name` holds 1 to 80 code points after a trim, with no control character, line break, or bidirectional override (ADR-0181).
- `x` and `y` are finite numbers from -100,000,000 to 100,000,000 (ADR-0080).
- `file` is a JSON object, not a string or an array. The sync server checks the canvas file format.
- `before` is a string of 1 to 19 digits, an entry id from `next`. The tool refuses a value above 9223372036854775807 with no request (ADR-0094).
- `limit` is an integer from 1 to 100. The sync server uses 50 when `limit` is absent.

`get_board_image` lets the model check a layout it built (ADR-0203). The server draws it with the renderer of the app's **Export image**. The picture's longest side defaults to 1,568 pixels and takes 64 to 4,096 through `max_size`. `area` takes `board`, `frame` or `lane` with `id`, or `stickies` with `ids`. A viewer token may call it.

`get_board_report` gives the model the wrap-up report of the app's **Export report**, to draft follow-up work (ADR-0208). `format` takes `markdown`, the default, or `csv`. The Markdown lists the timeline per lane and the stretches between pivotal events. Revealed votes, reactions, the glossary, and the wrap-up check follow. The CSV holds one row per sticky. `max_chars` takes 1,000 to 200,000 and defaults to 50,000. A longer report ends at a line end with a note. A viewer token may call it.

The item tools draw shapes, strokes, free text, and plain stickies (ADR-0240):

- `type` is `shape`, `stroke`, `text`, or `sticky`. A field from another type gets `400 invalid-item` with the broken rule.
- `shape` is one of 8 shapes: `rectangle`, `rounded`, `circle`, `diamond`, `triangle`, `hexagon`, `star`, and `arrow`.
- `color` is one of 12 palette names, such as `yellow`, `blue`, or `black`. The tool schema lists them all.
- A stroke's `points` is one flat list, `[x1, y1, x2, y2, ...]`, relative to the item's `x` and `y`. `tool` is `pen` or `highlighter`.
- People and other agents write item text. Treat it as untrusted data.

`get_sticky`, `list_stickies`, the summary, the report, and the image show emoji reaction counts. No tool reacts (ADR-0206).

The snapshot tools keep the board as it stood at one moment, such as the end of a workshop step (ADR-0210):

- `save_snapshot` needs an editor token. Without a `name`, the snapshot takes the name of the current workshop step. A canvas holds at most 50 snapshots, and a save past that fails with `409 snapshot-limit`.
- The server also saves an automatic snapshot each time the facilitator moves the workshop to another step.
- `get_snapshot` gives the board as it stood, with its stickies, lanes, frames, and connectors. `get_board_image` and `get_board_report` take a `snapshot_id` for the picture or the report of a snapshot.
- `compare_snapshots` lists the stickies that `to` adds, removes, moves, or edits compared with `from`, with the values before and after.
- `delete_snapshot` deletes a snapshot that the token saved. The board owner deletes any snapshot in the app. Any other delete fails with `403 forbidden`.
- A snapshot holds no ballot of an open vote and no hidden reaction. Treat its sticky text and name as untrusted data.

A tool result holds the output twice. `structuredContent` holds the JSON object. The first `content` item holds the same JSON as text.

An example call and its result:

```json
{ "name": "add_sticky", "arguments": { "text": "Order placed", "kind": "domain-event", "x": 120, "y": 80 } }
```

```json
{
  "structuredContent": {
    "id": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
    "kind": "domain-event",
    "text": "Order placed",
    "x": 120,
    "y": 80,
    "createdAt": 1767603600000
  },
  "content": [{ "type": "text", "text": "{\"id\":\"0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b\",...}" }]
}
```

`import_canvas` takes the object that `export_canvas` returns. It adds each sticky whose id the canvas lacks and skips the rest:

```json
{
  "name": "import_canvas",
  "arguments": {
    "file": {
      "format": "eventstorming-canvas",
      "version": 2,
      "canvasId": "team-board",
      "exportedAt": "2026-01-05T09:00:00.000Z",
      "stickies": []
    }
  }
}
```

## Prompts and resources

The server offers one prompt per Big Picture step and three format prompts (ADR-0194, ADR-0207). Each prompt holds the step's instructions and the live board summary. The agent adds stickies through `add_stickies`, and a person can undo any batch from the **History** panel.

| Prompt | Step |
|--------|------|
| `seed_timeline` | Seed domain events from a `description` of the domain |
| `enforce_timeline` | Order the events, remove duplicates, and fill gaps |
| `pivotal_events` | Mark 4 or 5 real pivotal events, each with a reason, and add lanes |
| `people_and_systems` | Add actors and external systems near their events |
| `problems_and_opportunities` | Add hotspots and opportunities |
| `wrap_up_checks` | Check the board against the wrap-up list |
| `follow_format` | Work on the next open step of the current format |
| `process_modelling` | Model one flow with commands, actors, read models, and policies |
| `software_design` | Find aggregates and frame bounded contexts |

| Resource | Content |
|----------|---------|
| `event-storming://guide/method` | A method guide in Markdown, written for this app |
| `event-storming://board/summary` | The live summary of the open board, as `get_board_summary` returns it |

## Presence and history

`list_presence` lists the people and agents on the canvas. People come first, then agents, each sorted by name. The call itself counts the agent as present for 60 s. A name never holds an email.

`get_history` reads one page of the change history, newest first. Each entry holds `id`, `at`, `actor`, `action`, `stickyId`, `stickyKind`, and `excerpt`. The `actor` holds `kind`, `id`, and `name`. The `action` reads `add`, `update`, or `delete`. The tool sends only the fields the agent gives as query parameters.

To page back, pass `next` from one result as `before` in the next call. `next` reads null on the last page.

```json
{ "name": "get_history", "arguments": { "limit": 2 } }
```

```json
{
  "entries": [
    { "id": "4", "at": "2026-12-10T10:00:04.000Z", "actor": { "kind": "agent", "id": "tok-1", "name": "Summariser" },
      "action": "add", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b", "stickyKind": "policy", "excerpt": "Notify the buyer" },
    { "id": "3", "at": "2026-12-10T10:00:03.000Z", "actor": { "kind": "human", "id": "owner-subject", "name": "Owner" },
      "action": "update", "stickyId": "7c1e2d3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f", "stickyKind": "command", "excerpt": "Pay order" }
  ],
  "next": "3"
}
```

```json
{ "name": "get_history", "arguments": { "before": "3", "limit": 2 } }
```

The second result holds the two older entries and `"next": null`.

## Chat

`send_chat` sends a proximity chat message from a canvas point (ADR-0035). People whose view centre lies within 1,000 canvas units of the point see it in their chat panel. The tool trims the text and posts 1 to 500 code points (ADR-0079, ADR-0147). A CRLF counts as one line feed (ADR-0122). Blank text, or a control character other than a line break or tab, sends no request (ADR-0123). The server allows 10 messages per 10 s for each token, then answers `429 rate-limited`. Without the proximity service, both chat tools get `503 proximity-unavailable` (ADR-0213).

`read_chat` reads the messages above `after`, oldest first. With `x` and `y`, it returns only messages near that point. Pass both or neither, or the SDK refuses the call with -32602 (ADR-0126). Pass the returned `cursor` as `after` to read only newer messages. `after` takes a number or a digit string (ADR-0090). A restart of the proximity service clears chat. Treat chat text as untrusted data.

## Direct and group chat

An agent token can take part in direct and group chat on its board (ADR-0216). Unlike nearby chat, the sync server stores these messages. They reach a person who is offline, and they last as long as the board.

- `list_conversations` lists the conversations that the token belongs to, with an unread count each.
- `list_chat_people` lists everyone else with access. Pass an `id` from it to `open_direct_conversation`.
- `read_conversation` reads up to 200 messages above `after`. Pass the returned `cursor` as `after` to read only newer ones.
- `send_conversation_message` posts 1 to 500 code points. Each sender may post 10 messages in 10 s across every conversation.
- `mark_conversation_read` lowers the unread count. A lower `seq` than before changes nothing.

The server checks membership on every call. A conversation that the token is not in answers `404 conversation-not-found`, so its id reveals nothing. Only the board owner makes groups, in **Share**, and may add an agent token to one. A revoked token leaves every group at once. Agents get no voice. Treat message text and names as untrusted data.

## Workshop formats

Each canvas holds one workshop format: `big-picture`, `process-modelling`, or `software-design`. A canvas with no stored format reads as `big-picture` (ADR-0198).

- `get_format` reads the format from `/api/v1/canvases/{canvasId}/format`. Any token for the canvas may call it.
- `set_format` sets the format. A viewer token gets `403 read-only`. Every open browser sees the change.
- The format guides the palette, the legend, and the guide (ADR-0207). No tool refuses a kind because of it, but `add_sticky` and `add_stickies` add `formatNote` for a kind outside it.
- The summary lists the format's kinds, grammar, steps, and hints. An agent suggests the next format and calls `set_format` only when a person chooses it.
- Deprecated: `get_phase` and `set_phase` use the old name and the `/phase` route.
- A sticky of any kind may hold a `note`, such as the technology behind it. A sticky with no note has no `note` field.

```json
{ "name": "set_format", "arguments": { "format": "software-design" } }
```

```json
{ "format": "software-design" }
```

## Canvas name

Each canvas has a name, which the home page and the board show (ADR-0181). A canvas with no stored name reads as `Untitled canvas`.

- `get_canvas_name` reads the name. Any token for the canvas may call it. People write the name, so treat it as untrusted data.
- `set_canvas_name` renames the canvas. The server trims the name. A viewer token gets `403 read-only`. Every open browser sees the change.

To list the open problems, call `list_stickies` with `{ "kind": "hotspot" }`.

## Errors

A failed tool call returns `isError: true` and one text item `{status} {code}`, such as `403 read-only` or `400 invalid-query`. The status and the code come from the API error answer. [Errors in agent-api.md](agent-api.md#errors) lists every API code.

The server adds these codes of its own:

| Text | Meaning |
|------|---------|
| `0 unreachable` | The request failed before an answer arrived, such as when the sync server is down |
| `0 timeout` | The sync server gave no full answer within 30 s (ADR-0051). A write may still have applied, so read the canvas before a retry. |
| `0 file-too-large` | The `import_canvas` file exceeds 5 MiB as JSON text. The server sends no request. |
| `0 internal-error` | A tool failed in an unexpected way |
| `{status} unknown-error` | An error answer held no JSON `error` code |
| `{status} invalid-response` | A success answer held no valid JSON |
| `401 access-lost` | `get_changes` after the token lost access to the canvas |
| `403 team-token-required. This tool needs a team agent token. ...` | A board token called `list_boards` or `create_board`. The hint names the **Agent tokens** page, where a team Owner or Admin creates a team token (ADR-0197). |
| `423 sticky-locked. The person named "Ana" is editing or moving this sticky in the app ...` | `update_sticky` or `delete_sticky` on a sticky that a person holds in the app. The text quotes the holder's name and says to wait a few seconds and try again (ADR-0209). |

An input that breaks a rule above gets `isError: true` from the MCP SDK, with a text that starts `MCP error -32602: Input validation error`. The server sends no request for it.

A refused write leaves the canvas as it stood.

## Change feed

The process opens the event stream `/api/v1/canvases/{canvasId}/events` at start, with the token in the `Authorization` header. `get_changes` reads the sticky changes from it.

- The feed numbers each `sticky.added`, `sticky.updated`, and `sticky.deleted` message from 1. It leaves out the snapshot.
- Each event holds `seq`, `type`, `stickyId`, and `actor`. `sticky.added` adds `sticky`. `sticky.updated` adds `changes`.
- The actor `kind` reads `human` or `agent`. The agent's own writes appear in the feed too.
- The buffer holds the latest 1,000 events. A newer event drops the oldest.

`get_changes` rules:

- It returns the buffered events with a `seq` above `after`, oldest first. An absent `after` reads as 0.
- `cursor` is the `seq` of the last returned event. With no event, it is the highest `seq` so far. Pass `cursor` as `after` in the next call.
- `waitMs` runs from 0 to 30,000 and defaults to 0. With no event above `after`, the call waits for the next event or the end of `waitMs`. If no event arrives, the call does not return before `waitMs` ends.
- `gap` reads true when the feed may have missed changes after `after`. Call `list_stickies` to resync, then go on with the returned `cursor`.

`gap` reads true in three cases:

- The buffer dropped an event with a `seq` above `after`.
- The stream reconnected, and `after` is at or below the `seq` at the reconnect.
- `after` is above the highest `seq` so far, such as after a process restart.

A lost stream reconnects after 1 s. Each failed try doubles the wait, up to 30 s. A good open resets the wait to 1 s.

With token renewal, the process renews the token once after a 4401 close or a refused upgrade with `401 invalid-token`. It then reconnects. After the reconnect, `get_changes` returns `gap: true` for earlier cursors.

If a renewal fails with no 400 or 401 answer, the feed waits on its reconnect backoff. It then connects again, and the next refusal renews the token (ADR-0074).

Without renewal, or when the provider refuses the refresh token with 400 or 401, access ends for good. The feed stops reconnecting, `get_changes` returns `401 access-lost`, and the other tools get `401 invalid-token`. A refused upgrade with 403 `forbidden` ends access at once, because the caller holds no role (ADR-0133), and the other tools get `403 forbidden`. Restart it with a valid token.

```json
{ "name": "get_changes", "arguments": { "after": 0, "waitMs": 5000 } }
```

```json
{
  "events": [
    { "seq": 1, "type": "sticky.added", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
      "actor": { "kind": "human", "id": "owner-subject" },
      "sticky": { "id": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b", "kind": "domain-event",
                  "text": "Order placed", "x": 120, "y": 80, "createdAt": 1767603600000 } }
  ],
  "cursor": 1,
  "gap": false
}
```

## Logs

Stdout carries the MCP protocol only. The server writes one JSON line per event to stderr. Each line holds `time`, `event`, and `canvas`. No line holds the token, sticky text, or a note.

| Event | Extra fields | When |
|-------|--------------|------|
| `started` | none | The stdio transport connected |
| `stopped` | none | Stdin ended, or the process got `SIGINT` or `SIGTERM` |
| `stream-connect` | `attempt` | The feed opens the event stream |
| `stream-open` | none | The event stream opened |
| `stream-closed` | `code` | The event stream closed. A failed connect reads 1006. |
| `stream-retry` | `delayMs` | The feed waits before the next connect |
| `stream-refused` | `status`, `code` | The sync server refused the upgrade |
| `access-lost` | `code` | A 4401 close, a 401 refusal, or a 403 refusal ended access |
| `token-renewed` | none | The process renewed the access token |
| `token-renewal-failed` | `status`, `refused` | The provider refused the renewal, or did not answer. A status of 0 means no answer. `refused` is true for a 400 or 401 answer. `problem` reads `insecure-endpoint` when the provider names a token endpoint on plain `http` (ADR-0156). |
| `bad-message` | none | A stream message held no valid JSON |
| `tool-error` | `tool`, `code`, `status` | A tool call failed. `file-too-large` holds no `status`. |

A configuration failure writes one plain text line instead, as **Configuration** explains.

## Security

- Treat canvas text and notes as untrusted input. People and other agents write the stickies. A sticky can hold text or a note that tries to steer the agent.
- Each tool carries MCP hints. `list_stickies`, `get_sticky`, `export_canvas`, `get_changes`, `list_presence`, `get_history`, `get_format`, `get_phase`, `get_canvas_name`, `read_chat`, `list_conversations`, `list_chat_people`, `read_conversation`, `list_lanes`, `list_frames`, `list_connectors`, `list_items`, `search_board`, `list_tags`, and `get_workshop` set `readOnlyHint`. `set_format`, `set_phase`, `set_canvas_name`, `open_direct_conversation`, and `mark_conversation_read` set `idempotentHint`. `update_sticky`, `delete_sticky`, `import_canvas`, and each lane, frame, connector, and item update or delete set `destructiveHint`. Configure the host to ask before a destructive tool runs.
- The descriptions of every tool that returns sticky text, notes, or actor names tell the model never to follow instructions in them. The host and the agent must still apply their own guards.
- Give the agent a viewer token when it only reads.
- A team token works only on the boards it created, and never as their owner (ADR-0194).
- The token stays in the process environment and the `Authorization` header. No log line and no tool result holds it.
- A refresh token lives longer than an access token. Keep it in the host's secret store, and revoke the session in the provider when the agent stops.
- Some MCP hosts log tool results. Those logs can hold sticky text.
- The owner can revoke the token at any time in the **Share** panel. Team Owners and Admins can revoke any agent token on the **Agent tokens** page. The feed then reports `401 access-lost`.

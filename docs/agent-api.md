# Agent API

This page explains how a program, such as an AI agent or a script, reads and edits a canvas. The OpenAPI file [`src/sync-server/docs/openapi.yaml`](../src/sync-server/docs/openapi.yaml) holds the exact schemas.

## Overview

An agent talks to the sync server on one port. The local address is `http://localhost:1234`. The agent has three ways in:

| Way in | Address | Use it to |
|--------|---------|-----------|
| REST API | `/api/v1/canvases/{canvasId}/...` | List, read, add, edit, move, re-kind, and delete stickies. Read and set the workshop format and the name. Export and import a canvas. Save, read, and compare snapshots. See who is present and read the edit history. Send and read proximity chat. |
| Event stream | `ws://localhost:1234/api/v1/canvases/{canvasId}/events` | Receive each sticky change as JSON while people edit |
| Yjs sync | `ws://localhost:1234/` | Join the canvas as a Yjs client, as the browser does. For JavaScript agents. |

An agent in an MCP host can call these routes through the MCP server. [`agent-mcp.md`](agent-mcp.md) explains how to start and configure it.

Each call needs a token. An agent uses an agent token. A person can use the same routes with an OpenID Connect access token from Keycloak.

A canvas id matches `^[a-z0-9-]{1,64}$`. A sticky id and a token id are UUIDs.

## Get a token

Only the canvas owner can issue an agent token. The owner must sign in through OpenID Connect. An agent token can never issue, list, or revoke a token.

The owner has two ways to issue a token:

- **Share dialog.** Open the canvas, then open **Share**. The **AI agents** section lists each active token, and each token that expired in the last 90 days, with its status badge. Press **Add an AI agent**, type the **Agent token name**, pick the **Token permission**, and press **Add agent**. The agent's stickies read "Agent: " and that name on the board. The page shows the secret once, with a **Copy** icon. Press **Done** to remove the secret from the page. Press the **Revoke** icon, an x next to a token, to revoke it. Press **Rotate** for a fresh secret. An expired token offers **Regenerate** and **Remove** instead (ADR-0211).
- **API.** Call the token routes below with the owner's access token.

A token binds to one canvas and one role:

- `editor` reads and writes stickies.
- `viewer` reads only. A write gets 403 `read-only`.

A token never holds the `owner` role. It cannot manage members or withdraw invites. An `editor` token can invite, as a person editor can. See [Invites from agents](#invites-from-agents).

A team Owner or Admin also issues team tokens, which create their own boards. See [Team agent tokens](#team-agent-tokens).

## Token routes

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/agent-tokens` | none | 200, a list of active and recently expired tokens | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/agent-tokens` | `{"name", "role", "expiresIn"?}` | 201, the token with its secret in `token` | 400, 401, 403, 404, 409, 500 |
| `DELETE /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` | none | 204 | 400, 401, 403, 404, 500 |
| `PATCH /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` | `{"name"}` | 200, the renamed token with no secret | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}/rotate` | `{"expiresIn"?}` | 200, the token with a fresh secret in `token` | 400, 401, 403, 404, 409, 500 |

The create body:

| Field | Rule |
|-------|------|
| `name` | 1 to 64 characters, with no control characters, no lone surrogate, no `@`, and at least one visible character (ADR-0086, ADR-0100, ADR-0130) |
| `role` | `editor` or `viewer` |
| `expiresIn` | Optional. One of `6h`, `12h`, `1d`, `3d`, `7d`, `14d`, `30d`, `60d`, `90d`, `6mo`, or `12mo`. The default is `7d`. |
| `expiresInHours` | Optional. An integer from 6 to 8760, in place of `expiresIn`. |
| `expiresInDays` | Optional. An integer from 1 to 365, kept for older clients. The server maps it to hours. |

Send at most one expiry field. A body with two gets 400 `invalid-body`. `6mo` means 4380 hours and `12mo` means 8760 hours.

Choose the shortest time that covers the work. A long-lived token is a bigger risk if it leaks, because anyone who holds it can use it until it ends or someone revokes it. Revoke a token when the work ends (ADR-0197).

The list never holds the secret or its hash. Each entry holds `id`, `name`, `role`, `createdBy`, `createdAt`, `expiresAt`, and `status`.

The list holds active tokens and tokens that expired in the last 90 days (ADR-0211). `status` reads `active` or `expired`. A revoked token never shows.

```sh
# The owner issues a token. OWNER_TOKEN holds the owner's OpenID Connect access token.
curl -s -X POST http://localhost:1234/api/v1/canvases/team-board/agent-tokens \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Summariser", "role": "editor"}'
```

```json
{
  "id": "6f1d3c1e-8a52-4b7e-9d0a-2f6c1b4e7a90",
  "name": "Summariser",
  "role": "editor",
  "createdBy": "owner-subject",
  "createdAt": "2026-01-05T09:00:00.000Z",
  "expiresAt": "2026-04-05T09:00:00.000Z",
  "token": "esa_<43 base64url characters>"
}
```

```sh
# The owner revokes the token.
curl -s -X DELETE http://localhost:1234/api/v1/canvases/team-board/agent-tokens/6f1d3c1e-8a52-4b7e-9d0a-2f6c1b4e7a90 \
  -H "Authorization: Bearer $OWNER_TOKEN"
```

Revocation closes every open connection of the token within 1 s. That covers Yjs connections and event streams. The next request with the token gets 401 `invalid-token`. A revoke also removes an expired token from the list.

### Rotate or regenerate a token

`POST .../agent-tokens/{tokenId}/rotate` gives a token a fresh secret and expiry (ADR-0211). On an active token it rotates the secret. On an expired token it regenerates it. The id, name, role, and boards stay.

- The body takes at most one expiry field, as the create body does. `{}` gives 7 days.
- The old secret stops at once, and its open connections close. The answer holds the fresh secret once, in `token`.
- A regenerate counts against the limit of 20 active tokens, so a full board gets 409 `token-limit`.
- A revoked token, or a token of another board, gets 404 `token-not-found`.

```sh
# The owner rotates the token and picks a 30-day lifetime.
curl -s -X POST http://localhost:1234/api/v1/canvases/team-board/agent-tokens/6f1d3c1e-8a52-4b7e-9d0a-2f6c1b4e7a90/rotate \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"expiresIn": "30d"}'
```

### Rename a token

`PATCH .../agent-tokens/{tokenId}` with `{"name"}` changes only the name of an active or expired token (ADR-0215). The secret, role, expiry, and boards stay.

- The name keeps the rules of the create body, and the answer holds no secret.
- Presence and the authors on stickies, the report, images, and the PDF show the name at once. The agent's sync connections reconnect under it.
- Earlier chat messages, history entries, and snapshots keep the old name.

## Use the token

An agent token reads `esa_` plus 43 base64url characters. It matches `^esa_[A-Za-z0-9_-]{43}$`. The server makes it from 32 random bytes.

Handle the secret with care:

- The server shows the secret once, in the create response. It keeps only a SHA-256 hash. Nobody can read the secret again.
- Keep the secret in a secret store or an environment variable. Never commit it to a repository.
- If you lose the secret, rotate the token. The agent then needs the fresh secret.
- Send the token in the `Authorization: Bearer` header.
- Never put the secret in a URL. Proxies and servers often write URLs to their logs.

```sh
export AGENT_TOKEN='esa_...'
curl -s http://localhost:1234/api/v1/canvases/team-board/stickies \
  -H "Authorization: Bearer $AGENT_TOKEN"
```

The server refuses a token with 401 `invalid-token` in these cases:

- The token has expired.
- The owner revoked it.
- The server does not know it.
- It belongs to another canvas.

A browser page must run on an origin in `ALLOWED_ORIGINS`. A program that sends no `Origin` header passes the origin check.

## Sticky routes

Each route accepts an agent token or a member's access token. The token role or the member role applies.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/stickies` | none. Optional query `kind`. | 200, every sticky, or every sticky of that kind, in `listStickies` order | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/stickies` | `{"text", "kind"?, "note"?, "pivotal"?, "validated"?, "resolved"?, "rephrase"?, "x", "y"}` | 201, the stored sticky | 400, 401, 403, 404, 500 |
| `GET /api/v1/canvases/{canvasId}/stickies/{stickyId}` | none | 200, one sticky, with its `reactions` counts when it has any | 400, 401, 403, 404, 500 |
| `PATCH /api/v1/canvases/{canvasId}/stickies/{stickyId}` | any of `text`, `kind`, `note`, `pivotal`, `validated`, `resolved`, `rephrase`, `x`, `y` | 200, the sticky after the edit | 400, 401, 403, 404, 423, 500 |
| `DELETE /api/v1/canvases/{canvasId}/stickies/{stickyId}` | none | 204 | 400, 401, 403, 404, 423, 500 |
| `GET /api/v1/canvases/{canvasId}/export` | none | 200, the canvas file, format version 2 | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/import` | a canvas file | 200, `{"imported", "skipped"}` | 400, 401, 403, 404, 500 |

A sticky read through `GET /stickies` or `GET /stickies/{stickyId}` may hold `reactions`, the count of each emoji reaction people gave it, such as `{"👍": 3}` (ADR-0206). Agents only read the field, and no route gives a reaction. It stays out while the facilitator hides the reactions during an open vote.

`listStickies` order sorts by `createdAt`, then by `id`. Stickies that one server process adds keep their order, also within one millisecond (ADR-0160).

A sticky with `pivotal: true` is a pivotal event (ADR-0190). Mark only the 4 or 5 events where the business flow moves from one phase to the next. The board draws a pivotal event larger, with a dashed dark grey boundary line across the whole board (ADR-0199). The phases are the spans between those lines, and nothing names them (ADR-0198). A patch of `pivotal: false` clears the mark. The deprecated `pivotalLabel` field still marks an event pivotal, and the server drops its text. The `label` kind is free text with no card. No palette offers it, but every route accepts it.

The `glossary` kind holds what a term means to the group, and every palette offers it (ADR-0193). A sticky with `rephrase: true` carries a flag to reword it. A patch of `rephrase: false` clears the flag.

### Sticky batches

`POST /api/v1/canvases/{canvasId}/sticky-batches` adds up to 200 stickies in one call, and every client gets them in one update (ADR-0194). A viewer gets 403 `read-only`.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `POST /api/v1/canvases/{canvasId}/sticky-batches` | `{"stickies": [...], "layout"?}` | 201, `{"batch", "stickies"}` | 400, 401, 403, 404, 409, 429, 500 |

- Each item holds the sticky fields of `POST /stickies`, with optional `x` and `y` that come together.
- An item's `event` is the index of an earlier domain event in the batch. The item stacks on that event's column. The stored sticky keeps the event's id in its `event` field (ADR-0202).
- A glossary item with no lane and no event goes in a row below every lane and sticky.
- With `layout` `timeline`, the default, events run left to right after the board's rightmost event. With `none`, every item needs `x` and `y`.
- The layout packs stickies 8 pixels apart with small seeded offsets, so neighbours may overlap at an edge (ADR-0200).
- Each sticky carries the caller as `author` and the batch id as `batch`. A person undoes the batch as one step.
- A bad body gets 400 `invalid-batch`. The body holds at most 256 KiB.
- Each 20 stickies take one write from the call limit. A batch past the limit or the canvas cap writes nothing.

### Tidy up

`POST /api/v1/canvases/{canvasId}/arrange` places the whole board on a tight grid in one write, and every client gets it in one update (ADR-0197). A viewer gets 403 `read-only`.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `POST /api/v1/canvases/{canvasId}/arrange` | `{}` | 200, `{"moved", "lanes", "frames", "batch"?}` | 400, 401, 403, 404, 429, 500 |
| `POST /api/v1/canvases/{canvasId}/layout` | `{"ids", "action"}`, 2 to 500 sticky or item ids and one of the nine layout actions | 200, `{"moved": [{"id", "x", "y"}]}` | 400, 401, 403, 404, 429, 500 |

- Domain events take one column each, left to right in their x order, across every lane. Neighbours keep 16 pixel gaps and never overlap (ADR-0200).
- Each lane is a row. Actors and external systems stack above their event, and every other kind stacks below.
- A sticky joins the event it shares a connector with. Else it joins the event its batch linked it to, while it stays in that column. Else it joins the nearest event in its lane.
- A glossary sticky joins an event only by a connector or a link. Else it goes in a row below the lowest lane (ADR-0202).
- A pivotal event's stickies stack in its own column, as any event's do (ADR-0204).
- Lanes keep their order and fit their rows. Frames fit the stickies they held.
- Any field in the body gets 400 `invalid-body`. The call takes one write from the call limit.
- The answer counts the stickies, lanes, and frames that moved or grew. A tidy board answers zeros and writes nothing.
- A tidy that moves anything records where each object was and where it went as one batch, and answers its id as `batch`. A person undoes the tidy as one step from the **History** panel (ADR-0202).
- `POST /layout` takes one action: `align-left`, `align-centre`, `align-right`, `align-top`, `align-middle`, `align-bottom`, `distribute-horizontal`, `distribute-vertical`, or `tidy`. Distribute needs 3 ids. Locked items stay, and the write is one change (ADR-0246).

### Pivotal events

`POST /api/v1/canvases/{canvasId}/pivotal-events` adds a pivotal event in a free column, and every client gets it in one update (ADR-0202). A viewer gets 403 `read-only`.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `POST /api/v1/canvases/{canvasId}/pivotal-events` | `{"text", "note"?, "after"?, "x"?, "y"?}` | 201, `{"batch", "sticky", "moved"}` | 400, 401, 403, 404, 409, 429, 500 |

- With `after`, the event goes past that event's column, in a column that no sticky of any lane holds. Its dashed line then crosses no sticky.
- When later stickies block that column, each sticky that starts past it moves right as far as it needs. Frames past it move, and a frame across it grows.
- With `x`, the event goes there, on the row of the nearest event unless `y` comes too. With neither, it goes after the right edge of every event.
- The pivotal event and the moves form one batch. A person undoes both as one step from the **History** panel.
- An `after` that names no sticky gets 404 `sticky-not-found`. One that names another kind gets 400 `after-not-event`. A bad body gets 400 `invalid-sticky`.

### Board image

`GET /api/v1/canvases/{canvasId}/image` draws the board as the app does, as a PNG or SVG picture (ADR-0203). Any member or agent token may call it, viewers included.

| Method and path | Query | Success | Errors |
|-----------------|-------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/image` | `format`, `area`, `id`, `ids`, `x`, `y`, `width`, `height`, `scale`, `maxSide`, `background`, `include` | 200, `image/png` or `image/svg+xml` | 400, 401, 403, 404, 429, 500 |

- `format` takes `png`, the default, or `svg`. A PNG records the board name and the export time as text chunks.
- `area` takes `board`, the default, or `frame` or `lane` with `id`. It also takes `stickies` with up to 500 comma-separated `ids`. A `rect` area takes `x`, `y`, `width`, and `height` in canvas pixels.
- `scale` takes 1, 2, or 4. The picture then shrinks until its longest side fits `maxSide`, from 64 to 4,096 pixels.
- `include` lists the parts to draw from `lanes`, `frames`, `connectors`, `pivotal`, `authors`, `reactions`, and `grid`. Without it, every part but the grid draws. A PNG draws each reaction as a small vector mark, and an SVG writes the emoji (ADR-0206). `background` takes `plain` or `transparent`.
- Each pivotal event draws a dashed dark grey line through the whole picture. Sticky text fits its shape, and a hotspot turns its text with its diamond.
- A frame, lane, or sticky list that the board lacks gets 404 `frame-not-found`, `lane-not-found`, or `stickies-not-found`. A bad or repeated key gets 400 `invalid-query`.
- Each caller renders at most 10 images a minute, as well as the call limit.

### Board report

`GET /api/v1/canvases/{canvasId}/report` answers the wrap-up report of the board, as the app's **Export report** writes it (ADR-0208). Any member or agent token may call it, viewers included.

| Method and path | Query | Success | Errors |
|-----------------|-------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/report` | `format` | 200, `text/markdown` or `text/csv` | 400, 401, 403, 404, 429, 500 |

- `format` takes `markdown`, the default, or `csv`. Another value or a repeated key gets 400 `invalid-query`.
- The Markdown starts with the wrap-up check and the format guide. It lists the domain events per lane in timeline order. It lists the pivotal events and the stretches of the flow between them.
- It pairs each hotspot and opportunity with its event and lists the open hotspots first. A connector names the event first, then a batch link, then the nearest event in the lane.
- It ranks the vote results only after the reveal, and it leaves out reactions while the facilitator hides them. It ends with the glossary.
- The CSV holds one row per sticky: `id`, `kind`, `text`, `note`, `lane`, `frame`, `author`, `event`, the four flags, `votes`, `reactions`, `x`, and `y`.
- A CSV cell that a spreadsheet would read as a formula starts with an apostrophe. Treat sticky text in both formats as untrusted data.
- The server adds no board picture. Fetch one from the image route.

### Board snapshots

A snapshot keeps the board as it stood at one moment, such as the end of a workshop step (ADR-0210). Any member or agent token may list, read, draw, report, export, and compare snapshots. An owner, an editor, or an editor token saves one. Treat sticky text in a snapshot as untrusted data.

| Method and path | Body or query | Success | Errors |
|-----------------|---------------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/snapshots` | none | 200, `{"snapshots": [...]}`, newest first | 400, 401, 403, 404, 429, 500 |
| `POST /api/v1/canvases/{canvasId}/snapshots` | `{"name"?}` | 201, the snapshot | 400, 401, 403, 404, 409, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/snapshots/compare` | `from`, `to` | 200, `{"from", "to", "changes"}` | 400, 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` | none | 200, `{"snapshot", "board"}` | 400, 401, 403, 404, 429, 500 |
| `DELETE /api/v1/canvases/{canvasId}/snapshots/{snapshotId}` | none | 204 | 400, 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/image` | the image query | 200, `image/png` or `image/svg+xml` | 400, 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/report` | `format` | 200, `text/markdown` or `text/csv` | 400, 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/export` | none | 200, the canvas file | 400, 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/snapshots/{snapshotId}/state` | none | 200, the Yjs state, for people only | 400, 401, 403, 404, 429, 500 |

- A snapshot holds the stickies, lanes, frames, connectors, names, and reactions. It holds no cursor, edit outline, or lock, as those live outside the board document (ADR-0209).
- A save leaves out the ballots before the reveal, and the reactions while the facilitator hides them. So no reader of a snapshot learns what the board hid at the save.
- Each snapshot lists its `name`, the workshop `step`, the `format`, `automatic`, and `createdAt`. It also lists `createdBy` with a kind and a name, the sticky count, and the size in `bytes`.
- `canDelete` is true for the owner, and for the editor or editor token that saved the snapshot. Anyone else gets 403 `forbidden` on a delete.
- A save without a name takes the name of the current workshop step, or `Snapshot`. A name follows the canvas name rules, else 400 `invalid-name`.
- When the facilitator moves the workshop to another step, the server saves an automatic snapshot. It takes the name of the step that ended, such as "End of Chaotic exploration". It skips a board that the newest snapshot already holds.
- A canvas holds at most 50 snapshots. A save past that gets 409 `snapshot-limit`, and an automatic save replaces the oldest automatic snapshot. A board state past 8 MiB gets 409 `snapshot-too-large`.
- `compare` lists the stickies in `added`, `removed`, `moved`, and `changed` from `from` to `to`, and counts the `unchanged`. Each entry in `changed` names its `fields` with the values `before` and `after`. A move under one board unit counts as none.
- The image route takes the query of the board image route and shares its limit of 10 images a minute. The report and export routes answer as the board's own routes do.
- The state route gives the app the stored state to read with the live board's readers. An agent token there gets 403 `forbidden`.

`{stickyId}` matches in any case. An import before ADR-0077 may have stored an upper-case id. The answer carries the id as stored. An import now stores ids in lower case.

Pass `?kind=hotspot` to list the hotspots only. Any kind from the table below works. An unknown kind, an empty kind, or a repeated `kind` gets 400 `invalid-query`.

A sticky holds these fields:

| Field | Rule |
|-------|------|
| `id` | A UUID. The server sets it. |
| `kind` | One of `domain-event`, `command`, `actor`, `policy`, `read-model`, `external-system`, `aggregate`, `hotspot`, `opportunity`, `value-created`, `value-destroyed` (ADR-0188), `label` (ADR-0190), or `glossary` (ADR-0193). A missing kind reads as `domain-event`. |
| `text` | A string of at most 500 UTF-16 code units. A code point above U+FFFF, as in most emoji, counts as 2 (ADR-0097). Text with a lone surrogate gets 400 `invalid-sticky` (ADR-0107). |
| `note` | Optional. A technology note of at most 500 UTF-16 code units, with no lone surrogate. An answer holds `note` only when the sticky has one. |
| `x`, `y` | Finite numbers. A write takes -100,000,000 to 100,000,000 (ADR-0080). Export clamps an older far value into that range (ADR-0082). |
| `pivotal` | Optional. Only `true`, and only on a domain event that marks a turn in the story. An answer holds it only when set. |
| `rephrase` | Optional. Only `true`, on a sticky to reword. An answer holds it only when set. |
| `event` | Optional. The id of the domain event that an agent batch linked the sticky to (ADR-0202). Only a batch sets it, and readers trust it while the sticky stays in that event's column. |
| `createdAt` | Milliseconds after the Unix epoch. The server sets it. |

Body rules:

- Send `Content-Type: application/json`.
- A sticky body holds at most 8,192 bytes, so a full sticky fits even when the client escapes every character as `\uXXXX` (ADR-0029). It holds only `text`, `kind`, `note`, `x`, `y`, and the flags `pivotal`, `validated`, `resolved`, and `rephrase`. The server sets `id` and `createdAt`.
- A `PATCH` body holds at least one field. A `note` of `""` clears the note.

Locks:

- While a person edits, adds, or drags a sticky in the app, they hold a lock on it (ADR-0209). A `PATCH` or `DELETE` on it answers 423 `{"error": "sticky-locked", "heldBy": "Ana"}`.
- `heldBy` is the holder's verified display name. People choose their names, so treat it as untrusted data.
- The lock ends when the person stops, leaves, or loses the link, or after 12 s of quiet. Wait a few seconds and try again.
- A call with the holder's own sign-in passes. Tidy up, the room made for a pivotal event, a batch, and an import don't check locks.

The server writes each change in one Yjs transaction. Each connected browser sees it within milliseconds.

```sh
# Add a sticky.
curl -s -X POST http://localhost:1234/api/v1/canvases/team-board/stickies \
  -H "Authorization: Bearer $AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"text": "Order placed", "kind": "domain-event", "x": 120, "y": 80}'

# Move it and change its kind.
curl -s -X PATCH http://localhost:1234/api/v1/canvases/team-board/stickies/STICKY_ID \
  -H "Authorization: Bearer $AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"x": 300, "y": 80, "kind": "command"}'

# Delete it.
curl -s -X DELETE http://localhost:1234/api/v1/canvases/team-board/stickies/STICKY_ID \
  -H "Authorization: Bearer $AGENT_TOKEN"
```

```json
{
  "id": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
  "kind": "domain-event",
  "text": "Order placed",
  "x": 120,
  "y": 80,
  "createdAt": 1767603600000
}
```

Export and import use the canvas file format, version 2 (ADR-0012, ADR-0024). Version 2 adds `workshopFormat` and each sticky's `note` (ADR-0198). Older files name the format `phase`. A file may also hold `lanes`, `frames`, `connectors`, and `items` (ADR-0190, ADR-0240). A sticky may also hold the `pivotal`, `validated`, `resolved`, and `rephrase` flags (ADR-0191, ADR-0193). Older readers skip those keys. Import reads versions 1 and 2. An import body holds at most 5 MiB, with any number of stickies (ADR-0112). Import adds each sticky whose id the canvas lacks. It skips each id that the canvas holds. When the file names a `workshopFormat` or a `phase`, import sets the workshop format. Export writes the canvas `name` when the canvas holds one. Import sets that name only on a canvas that holds no name (ADR-0181).

```sh
curl -s http://localhost:1234/api/v1/canvases/team-board/export \
  -H "Authorization: Bearer $AGENT_TOKEN" > team-board.json

curl -s -X POST http://localhost:1234/api/v1/canvases/other-board/import \
  -H "Authorization: Bearer $OTHER_AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  --data-binary @team-board.json
```

```json
{ "imported": 2, "skipped": 1 }
```

## Lane, frame, and connector routes

Lanes, frames, and connectors give the board its structure (ADR-0190). Tokens and roles work as on the sticky routes. Names follow the canvas name rules, and sizes run from 40 to 100,000.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/lanes` | none | 200, every lane, top to bottom | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/lanes` | `{"name", "y", "height"?}` | 201, the stored lane | 400, 401, 403, 404, 409, 500 |
| `PATCH /api/v1/canvases/{canvasId}/lanes/{laneId}` | any of `name`, `y`, `height` | 200, the lane after the edit | 400, 401, 403, 404, 500 |
| `DELETE /api/v1/canvases/{canvasId}/lanes/{laneId}` | none | 204 | 400, 401, 403, 404, 500 |
| `GET /api/v1/canvases/{canvasId}/frames` | none | 200, every frame, by creation time | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/frames` | `{"name", "x", "y", "width"?, "height"?}` | 201, the stored frame | 400, 401, 403, 404, 409, 500 |
| `PATCH /api/v1/canvases/{canvasId}/frames/{frameId}` | any of `name`, `x`, `y`, `width`, `height` | 200, the frame after the edit | 400, 401, 403, 404, 500 |
| `DELETE /api/v1/canvases/{canvasId}/frames/{frameId}` | none | 204 | 400, 401, 403, 404, 500 |
| `GET /api/v1/canvases/{canvasId}/connectors` | none | 200, every connector whose two ends exist | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/connectors` | `{"from", "to", "style"?, "arrow"?, "label"?}`, two sticky or item ids | 201, the stored connector, or the one that already joins the pair | 400, 401, 403, 404, 409, 500 |
| `PATCH /api/v1/canvases/{canvasId}/connectors/{connectorId}` | `{"style"?, "arrow"?, "label"?}`, at least one field | 200, the stored connector | 400, 401, 403, 404, 500 |
| `DELETE /api/v1/canvases/{canvasId}/connectors/{connectorId}` | none | 204 | 400, 401, 403, 404, 500 |

A bad body, or a connector to a missing sticky, gets 400 `invalid-lane`, `invalid-frame`, or `invalid-connector`. An unknown id gets 404 `lane-not-found`, `frame-not-found`, or `connector-not-found`. Deleting a sticky deletes its connectors. A frame stores no list of its contents.

## Item routes

Items are the shapes, strokes, free text, and plain stickies of ADR-0240. Roles work as on the sticky routes.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/items` | none | 200, every item by `z` | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/items` | `{"type", "x", "y", ...}` | 201, the stored item | 400, 401, 403, 404, 409, 500 |
| `PATCH /api/v1/canvases/{canvasId}/items/{itemId}` | any item field | 200, the item | 400, 401, 403, 404, 500 |
| `DELETE /api/v1/canvases/{canvasId}/items/{itemId}` | none | 204 | 400, 401, 403, 404, 500 |

The `Item` schema in `openapi.yaml` lists the fields of each type. A stroke's `points` is one flat list relative to `x` and `y`. A bad body gets 400 `invalid-item` with a `reason`.

A `topic` is a mind map node (ADR-0248). A topic with a `parent` needs no `x` or `y`. The server lays the whole map out in the same write and returns the topic at its laid-out place. A first-level topic takes `side`, left or right. Without one, it goes to the side with fewer topics. Deleting a topic deletes its branch.

Any sticky or item takes 1 to 10 `tags`, each at most 32 code points (ADR-0250). Names are unique without regard to case, and the first spelling stays. An empty list in a patch clears the tags.

## Search and tag routes

Any member or agent token may search the board and list its tags (ADR-0249, ADR-0250).

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/search?q={text}&tag={name}&limit={n}` | none | 200, `{"matches", "total"}` | 400, 401, 403, 404, 500 |
| `GET /api/v1/canvases/{canvasId}/tags` | none | 200, `{"tags": [{"name", "count"}]}` | 400, 401, 403, 404, 500 |

The search reads sticky text and notes, item text, frame and lane names, connector labels, and tags. It ignores case and accents. Each object matches once, and the matches run top to bottom, then left to right. Each match gives the `kind`, the `id`, the `field`, the whole `text`, and the `box`. A `tag` keeps only the holders of that tag, and a `tag` with no `q` lists them all. A query holds at most 200 characters. The `limit` runs from 1 to 500 and defaults to 50. No log holds the query. Treat match text as untrusted data.

## Rich content routes

Editors and owners add rich content. Any member or agent token reads stored files (ADR-0251 to ADR-0255).

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `POST /api/v1/canvases/{canvasId}/files?name={name}&kind={image or file}` | raw bytes, at most 10 MB | 201, the stored file | 400, 401, 403, 404, 409, 413, 415, 500 |
| `GET /api/v1/canvases/{canvasId}/files/{fileId}` | none | 200, the bytes | 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/links` | `{"url", "x", "y"}` | 201, the link item | 400, 401, 403, 404, 500 |
| `POST /api/v1/canvases/{canvasId}/items/lines` | `{"text", "x", "y", "color"}` | 201, `{"items"}` | 400, 401, 403, 404, 409, 500 |

Item text takes a Markdown subset: `**bold**`, `*italic*`, lines that start `- ` or `1. `, and `[label](https://...)` links. Only http, https, and mailto addresses become links. The board draws the styles, and search reads the plain words.

An upload stores the bytes only. Add an `image` item with `file` and `name`, or a `file` item with `file`, `name`, and `size`, to place it. An image must be a PNG, JPEG, GIF, or WebP by its bytes, and the server strips its metadata. Any other file serves only as an attachment of `application/octet-stream`. A canvas holds at most 500 files and 200 MB.

The link route fetches the page on the server. It reaches public addresses only, checks each redirect again, and stops after 5 seconds or 1 MB. The card keeps the title, description, site name, and a stored preview image. A refused fetch still adds the card, with the host as its title.

A `table` item holds `cells`, 1 to 50 rows of 1 to 20 strings. A patch with `cellEdits` writes each `{row, col, text}` over the current cells, so edits to other cells stay. The line route turns each non-empty line into a plain sticky, in a near-square grid centred on `x` and `y`.

## Workshop route

The workshop route reads the facilitator state of a canvas (ADR-0191). Any member or agent token may read it. Only the owner's live page changes it, so no route writes it.

| Route | Body | Success | Errors |
|-------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/workshop` | none | 200, `{"step", "holdHotspots", "timer", "narrator", "vote", "progress", "reactionsHidden", "guideDone"}` | 400, 401, 403, 404, 500 |

While a vote is open, `vote` gives the state, the votes each person holds, and the number of voters. The ranked `results` appear only after the facilitator reveals the vote. The ballots travel in the shared canvas document. The app hides them, but a member who reads the raw document can see them. A sticky may hold `validated` and `resolved` ticks, which the sticky routes take. A REST create records the caller as the sticky's `author`. `reactionsHidden` is true while the facilitator hides the emoji reactions during an open vote (ADR-0206). `guideDone` lists the guide steps the owner ticked (ADR-0207).

## Format routes

The workshop format names the kind of EventStorming session a canvas holds: `big-picture`, `process-modelling`, or `software-design` (ADR-0024, ADR-0198). It guides the palette, the legend, and the Guide panel (ADR-0207). No route refuses a sticky kind because of the format. The routes give the same 401, 403, and 404 answers as `GET /stickies`.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/format` | none | 200, `{"format"}` | 400, 401, 403, 404, 500 |
| `PUT /api/v1/canvases/{canvasId}/format` | `{"format"}` | 200, `{"format"}` after the change | 400, 401, 403, 404, 500 |
| `GET /api/v1/canvases/{canvasId}/phase` | none | 200, `{"phase"}` | 400, 401, 403, 404, 500 |
| `PUT /api/v1/canvases/{canvasId}/phase` | `{"phase"}` | 200, `{"phase"}` after the change | 400, 401, 403, 404, 500 |

- Any role reads the format. A canvas with no stored format reads `big-picture`.
- An owner, an editor, or an editor token sets it. A viewer gets 403 `read-only`.
- The body holds `format` only, at most 4,096 bytes. An unknown format, a missing `format`, an extra field, or bad JSON gets 400 `invalid-body`.
- Every open browser sees the change through Yjs.
- ADR-0198 keeps the two phase routes as deprecated aliases. They read and set the same format under the key `phase`. Prefer the format routes.

```sh
curl -s -X PUT http://localhost:1234/api/v1/canvases/team-board/format \
  -H "Authorization: Bearer $AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"format": "process-modelling"}'
```

```json
{ "format": "process-modelling" }
```

## Name routes

Each canvas has a name (ADR-0181). A canvas with no stored name reads `Untitled canvas`. The routes give the same 401, 403, and 404 answers as `GET /stickies`.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/name` | none | 200, `{"name"}` | 400, 401, 403, 404, 500 |
| `PUT /api/v1/canvases/{canvasId}/name` | `{"name"}` | 200, `{"name"}` as stored | 400, 401, 403, 404, 500 |

- Any role reads the name.
- An owner, an editor, or an editor token renames the canvas. A viewer gets 403 `read-only`.
- The body holds `name` only, at most 4,096 bytes. A missing `name`, a name that is not a string, an extra field, or bad JSON gets 400 `invalid-body`.
- The server trims the name. A name that is then empty or longer than 80 code points gets 400 `invalid-name`. So does a name with a control character, a line break, or a bidirectional override.
- Every open browser sees the change through Yjs.

```sh
curl -s -X PUT http://localhost:1234/api/v1/canvases/team-board/name \
  -H "Authorization: Bearer $AGENT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "Checkout flow"}'
```

```json
{ "name": "Checkout flow" }
```

## Canvas list

The home page lists a person's canvases through `GET /api/v1/canvases` (ADR-0181). A canvas token gets 403 `team-token-required` (ADR-0197).

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `GET /api/v1/canvases` | none | 200, `{"canvases": [...]}` | 401, 403, 429, 500 |
| `POST /api/v1/canvases` | none, or `{}` | 201, `{"canvasId", "name", "role"}` | 400, 401, 403, 409, 429, 500 |

- The list holds each canvas the person belongs to, then each pending invite to their verified email. It holds at most 1,000 entries, with the latest change first.
- Each entry holds `canvasId`, `name`, `role`, `format`, `phase`, `changedAt`, `preview`, and `invited`. `phase` is a deprecated copy of `format`. The preview lists up to six sticky kinds from left to right.
- `changedAt` is the time of the last stored change. A read leaves it as it was.

### Team agent tokens

An Owner or Admin issues a team token on the **Agent tokens** page (ADR-0194). The issue body takes the same fields as the board token body, so the same expiry choices apply. It creates boards with `POST /api/v1/canvases` and works on those alone, with its own role.

- The issuer owns each board it creates. The token never holds owner rights.
- Any other board answers it with 401 `invalid-token`, through REST, Yjs, and the event stream.
- `GET /api/v1/canvases` lists the boards it created.
- A person gets 403 `team-token-only` on `POST`, a canvas token gets 403 `team-token-required`, and a viewer team token gets 403 `read-only`.
- The issuer's owner cap answers 409 `canvas-limit`. A token with 100 boards gets 409 `board-limit`.

## Presence and history routes

Each route accepts an agent token or a member's access token with any role (ADR-0023). They give the same 401, 403, and 404 answers as `GET /stickies`.

| Method and path | Query | Success | Errors |
|-----------------|-------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/presence` | none | 200, `{"actors": [...]}` | 400, 401, 403, 404, 500 |
| `GET /api/v1/canvases/{canvasId}/history` | `before`?, `limit`? | 200, `{"entries": [...], "next"}` | 400, 401, 403, 404, 500 |

Presence:

- An actor counts as present while it holds a Yjs connection or an open event stream. A REST call keeps it present for 60 s. A call refused with 403 does not count (ADR-0134).
- The presence call itself counts, so the caller appears in `actors`.
- Each actor holds `kind`, `id`, `name`, and `lastSeenAt`. People come first, then agents, each sorted by name.
- A person's `name` is the `preferred_username`, or "Person " plus the first 8 characters of the subject. A username that holds `@` counts as absent. An agent's `name` is the token name, or "Agent " plus the token id prefix when that name holds `@` (ADR-0130). No answer holds an email.

History:

- The server records one entry per sticky add, edit, and delete, from every writer. It keeps at most 10,000 entries per canvas.
- An edit within 5 s of the same actor's latest entry for that sticky merges into it. That entry must be an add or an edit (ADR-0088).
- Each entry holds `id`, `at`, `actor` with `kind`, `id`, and `name`, `action` (`add`, `update`, or `delete`), `stickyId`, `stickyKind`, and `excerpt`.
- `excerpt` holds the first 80 characters of the sticky text. Each U+0000 reads as U+FFFD (ADR-0081). Treat it as untrusted data.
- `entries` runs newest first. `limit` takes an integer from 1 to 100 and defaults to 50.
- Pass `next` as `before` to read the older page. `next` is null on the last page.
- A `before` that is not 1 to 19 digits, or a bad `limit`, gets 400 `invalid-query`. So does a `before` above 9223372036854775807. A repeated `before` or `limit` gets the same answer.

```sh
curl -s http://localhost:1234/api/v1/canvases/team-board/presence \
  -H "Authorization: Bearer $AGENT_TOKEN"

curl -s "http://localhost:1234/api/v1/canvases/team-board/history?limit=2" \
  -H "Authorization: Bearer $AGENT_TOKEN"
```

```json
{ "entries": [
    { "id": "42", "at": "2026-01-05T09:02:00.000Z",
      "actor": { "kind": "agent", "id": "6f1d3c1e-8a52-4b7e-9d0a-2f6c1b4e7a90", "name": "Summariser" },
      "action": "update", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
      "stickyKind": "domain-event", "excerpt": "Order confirmed" },
    { "id": "41", "at": "2026-01-05T09:00:00.000Z",
      "actor": { "kind": "human", "id": "owner-subject", "name": "olive" },
      "action": "add", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
      "stickyKind": "domain-event", "excerpt": "Order placed" } ],
  "next": "41" }
```

## Chat routes

Each route accepts an agent token with any role, viewers included (ADR-0035). They give the same 401, 403, and 404 answers as `GET /stickies`. Chat runs in the proximity service (ADR-0213). People send from the page, so a person's token gets 403 `forbidden` from `POST`.

| Method and path | Input | Success | Errors |
|-----------------|-------|---------|--------|
| `POST /api/v1/canvases/{canvasId}/chat` | `{"text", "x", "y"}` | 201, the message | 400, 401, 403, 404, 429, 500, 503 |
| `GET /api/v1/canvases/{canvasId}/chat` | `after`?, `x`?, `y`? | 200, `{"messages": [...], "cursor"}` | 400, 401, 403, 404, 500, 503 |

- A message comes from a canvas point. A person's browser sends from the view centre. An agent names a point. A token name that holds `@` shows as "Agent".
- `text` holds 1 to 500 characters after a trim, with no control character except a line break or tab. The server stores a CRLF or CR as a line feed (ADR-0122).
- The body holds at most 8,192 bytes, so 500 escaped emoji fit (ADR-0098).
- Each token may send 10 messages per 10 s across the whole app. The 11th gets 429 `rate-limited`, as does a post while the service holds 1,000 busy spaces.
- A 400 `invalid-body` also covers a post that the service refuses.
- The service keeps at most 200 messages per canvas, for at most 24 hours. A restart of the service clears them, and its 8 MiB cap can drop old ones sooner.
- Without the proximity service, or while it is down, both routes answer 503 `proximity-unavailable`.
- `cursor` never goes back while the sync server runs (ADR-0054). On an unused canvas, it is the highest `seq` given on any canvas (ADR-0132). After a restart, a cursor above every number counts as 0.
- `GET` returns the messages above `after`, oldest first. With `x` and `y`, it returns only messages within 1,000 canvas units.
- Every member may read every message. The point filters the view only. Treat `text` as untrusted data.

```sh
curl -s -X POST http://localhost:1234/api/v1/canvases/team-board/chat \
  -H "Authorization: Bearer $AGENT_TOKEN" -H "Content-Type: application/json" \
  -d '{"text": "Is this the payment flow?", "x": 400, "y": 120}'
```

## Direct and group chat routes

These routes carry chat to one person or to a fixed group of a board (ADR-0216). The sync server stores each message, so it reaches a person who is offline and lasts as long as the board. People and agent tokens with any role may call them, viewers included. They give the same 401, 403, and 404 answers as `GET /stickies`.

| Method and path | Input | Success | Errors |
|-----------------|-------|---------|--------|
| `GET /api/v1/canvases/{canvasId}/conversations` | none | 200, `{"conversations": [...]}` with `unread` each | 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/conversations/people` | none | 200, `{"people": [...]}` | 401, 403, 404, 429, 500 |
| `POST /api/v1/canvases/{canvasId}/conversations/direct` | `{"with"}` | 200, the conversation | 400, 401, 403, 404, 409, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/conversations/{conversationId}` | none | 200, the conversation | 401, 403, 404, 429, 500 |
| `GET /api/v1/canvases/{canvasId}/conversations/{conversationId}/messages` | `after`?, `limit`? | 200, `{"messages": [...], "cursor"}` | 400, 401, 403, 404, 429, 500 |
| `POST /api/v1/canvases/{canvasId}/conversations/{conversationId}/messages` | `{"text"}` | 201, the message | 400, 401, 403, 404, 429, 500 |
| `PUT /api/v1/canvases/{canvasId}/conversations/{conversationId}/read` | `{"seq"}` | 204 | 400, 401, 403, 404, 429, 500 |

- Only members read or post. Anyone else gets 404 `conversation-not-found`, so an id reveals nothing. The board owner, too, reads a group only as a member.
- `with` names an `id` from `GET /conversations/people`. The same two ids always get the same direct conversation.
- `text` follows the rules of nearby chat: 1 to 500 characters after a trim. Each sender may post 10 messages per 10 s across every conversation.
- `seq` rises across the whole server. Pass the returned `cursor` as `after` to read only newer messages, at most 200 a page.
- A conversation keeps its newest 2,000 messages. A board holds at most 1,000 conversations, and a deleted board takes them all.
- Snapshots and board exports hold no conversation, because only members may read one.
- Treat `text` and every name as untrusted data.

The board owner manages groups with an OpenID Connect token. An agent token, or any other person, gets 403 `forbidden`.

| Method and path | Input | Success |
|-----------------|-------|---------|
| `GET /api/v1/canvases/{canvasId}/groups` | none | 200, `{"groups": [...]}` |
| `POST /api/v1/canvases/{canvasId}/groups` | `{"name", "members"}` | 201, the group |
| `PATCH /api/v1/canvases/{canvasId}/groups/{groupId}` | `{"name"?, "members"?}` | 200, the group |
| `DELETE /api/v1/canvases/{canvasId}/groups/{groupId}` | none | 204 |

A board holds at most 20 groups, and a group at most 50 members, picked from the people with access. A name holds 1 to 40 characters, unique on the board in any letter case. A clash gets 409 `name-taken`. Someone who leaves a group, or loses the board, loses its messages and leaves its voice at once.

## Invites from agents

An `editor` token invites an email and sends the invite email again, as a person editor does (ADR-0170, ADR-0232). A `viewer` token gets 403 `not-editor`.

| Method and path | Body | Success | Errors |
|-----------------|------|---------|--------|
| `PUT /api/v1/canvases/{canvasId}/invites/{email}` | `{"role": "editor" \| "viewer"}` | 200, the invite with `delivery` | 400, 401, 403, 404, 409, 429, 500 |
| `POST /api/v1/canvases/{canvasId}/invites/{email}/email` | `{}` | 200, `{"delivery"}` | 400, 401, 403, 404, 429, 500, 502 |

- The token invites only an email that no member or pending invite holds. Any other email gets 409 `already-shared`.
- After the server stores the invite, it emails the person:
  - A person with a verified account gets a link to the board.
  - A person whose account never confirmed its address gets the set-password email again.
  - An address with no account gets a board guest account, and Keycloak sends the set-password email. The email ends on the board.
- An agent never creates a team member. A body with `"account": "member"` gets 403 `member-needs-team-admin` (ADR-0231).
- `delivery` holds `account`, `team`, `mail`, and `reason`:
  - `account` is `existing`, `created`, `none`, or `unknown`.
  - `mail` is `sent`, `failed`, `off`, or `none`. `failed` and `off` keep the invite, so a later resend can send the email.
  - `team` is `guest`, `member`, or null.
  - `reason` is `inviter-cannot-create`, `team-off`, `team-unavailable`, `create-failed`, or null.

Example:

```json
{
  "kind": "invite",
  "email": "new.person+team@example.com",
  "role": "editor",
  "invitedAt": "2027-01-01T01:20:00.000Z",
  "delivery": { "account": "created", "team": "guest", "mail": "sent", "reason": null }
}
```

## Routes for people only

The other sharing routes serve people, not agents. An agent token there gets 403 `not-member`.

| Method and path | Purpose |
|-----------------|---------|
| `GET /api/v1/canvases/{canvasId}/members` | Lists members and invites, oldest invite first (ADR-0110) |
| `PUT /api/v1/canvases/{canvasId}/invites/{email}` | Invites an email, or sets a member's role (ADR-0085, ADR-0099, ADR-0124). The email holds at most 254 code points. It emails the person. For an address with no account, only a team Owner or Admin may send `"account": "member"` (ADR-0231, ADR-0232) |
| `POST /api/v1/canvases/{canvasId}/invites/{email}/email` | Sends the invite email again for a pending invite (ADR-0232) |
| `DELETE /api/v1/canvases/{canvasId}/invites/{email}` | Withdraws an invite |
| `DELETE /api/v1/canvases/{canvasId}/members/{subject}` | Removes a member |
| `GET /api/v1/canvases/{canvasId}/team-tokens` | Lists the active and recently expired team tokens that work on the board, with their status, for any member. It never holds a secret, and an agent token gets 403 `human-only` (ADR-0195) |
| `POST /api/v1/canvases/{canvasId}/proximity/ticket` | Gives a person a one-time ticket into the proximity space of the canvas, for voice (ADR-0213) |
| `POST /api/v1/canvases/{canvasId}/conversations/{conversationId}/ticket` | Gives a member a one-time ticket into the side space of a direct or group conversation, for its voice (ADR-0216) |
| `GET /api/v1/canvases/{canvasId}/tutorial-progress` | Reads the caller's own tutorial progress |
| `GET /api/v1/team/me` | Reads the caller's own team role and any waiting email change (ADR-0169, ADR-0182) |
| `PATCH /api/v1/team/me` | Changes the caller's own name and email, never their role. An email change waits for its confirmation (ADR-0182) |
| `GET /api/v1/team/me/setup` | Reads the set-up form of an invited account (ADR-0233) |
| `PUT /api/v1/team/me/setup` | Saves the set-up form (ADR-0235) |
| `GET /api/v1/team/me/username-availability` | Says whether a username is free (ADR-0234) |
| `GET /api/v1/team/people` | Lists the people of the team |
| `POST /api/v1/team/people` | Adds a person |
| `PATCH /api/v1/team/people/{personId}` | Changes a person's name, email, or team role |
| `POST /api/v1/team/email-change/confirm` | Confirms a person's email change with the token from the link the server sent. Needs no sign-in (ADR-0182) |
| `POST /api/v1/team/email-change/block` | Blocks a pending email change with the token from the email to the old address. Needs no sign-in (ADR-0176, ADR-0182) |
| `POST /api/v1/team/people/{personId}/remove` | Removes a person, deletes their account, and hands any boards to an inheritor (ADR-0174) |
| `POST /api/v1/team/people/{personId}/setup-email` | Sends the set-password email again |
| `POST /api/v1/team/people/{personId}/support-request` | Asks support to remove another Owner or change their role (ADR-0175) |
| `DELETE /api/v1/team/support-requests/{requestId}` | Withdraws a request to support (ADR-0175) |
| `GET /api/v1/team/agent-tokens` | Lists every active and recently expired agent token, canvas and team, with its status, boards, and issuer. Owners and Admins only, and never a secret (ADR-0194, ADR-0211) |
| `POST /api/v1/team/agent-tokens` | Issues a team agent token and returns its secret once. Owners and Admins only (ADR-0194) |
| `DELETE /api/v1/team/agent-tokens/{tokenId}` | Revokes a canvas or team token and closes its connections on each of its boards at once (ADR-0194) |
| `PATCH /api/v1/team/agent-tokens/{tokenId}` | Renames a canvas or team token with `{"name"}` on each of its boards. Owners and Admins only (ADR-0215) |
| `POST /api/v1/team/agent-tokens/{tokenId}/rotate` | Rotates or regenerates a canvas or team token, and returns its fresh secret once. The old secret's connections close on each board (ADR-0211) |
| `PUT /api/v1/canvases/{canvasId}/tutorial-progress` | Stores the caller's own tutorial progress, at most 20 times in 10 s. Each `start.stickies` item must be an object (ADR-0108). The step id and event name limits count code points (ADR-0109). |

An agent token on the proximity ticket route gets 403 `forbidden`, because agents do not join voice (ADR-0213). The tutorial progress routes answer an agent the same way (ADR-0045). The team routes answer an agent token with 403 `human-only`.

## Errors

Each error answer holds a JSON body such as `{"error": "invalid-token"}`. Read the `error` code, not the status text.

| Status | Code | Meaning |
|--------|------|---------|
| 400 | `invalid-body` | A malformed canvas id, sticky id, or token id. On the token routes, also a bad create body. A bad `PUT /format` or `PUT /phase` body. |
| 400 | `invalid-sticky` | The sticky body is not JSON, lacks the JSON content type, or breaks a sticky rule |
| 400 | `invalid-canvas-file` | The import body lacks the JSON content type, breaks the canvas file format, or adds a sticky that breaks a rule |
| 400 | `body-too-large` | The body exceeds its route's cap. A sticky or chat write allows 8,192 bytes, tutorial progress 262,144, an import 5 MiB, and any other body 4,096. The server answers at once and then closes the connection, so stop the upload (ADR-0159). |
| 400 | `invalid-query` | A bad or repeated history `before` or `limit`, sticky `kind`, chat `after`, `x`, or `y`, image option, or report `format`. A snapshot compare without one `from` and one `to`. |
| 400 | `invalid-batch` | A sticky batch body is not JSON or breaks a batch rule (ADR-0194) |
| 400 | `invalid-token-id` | A malformed token id on `DELETE` or `PATCH /api/v1/team/agent-tokens/{tokenId}`, or its `/rotate` route |
| 400 | `invalid-path` | A token route path segment holds bad percent-encoding |
| 401 | `invalid-token` | A missing, unknown, expired, or revoked token, or a token for another canvas |
| 403 | `origin` | The browser origin is not in `ALLOWED_ORIGINS` |
| 403 | `forbidden` | The signed-in person holds no role on the canvas |
| 403 | `read-only` | A viewer token or a viewer tried to write |
| 403 | `human-only` | An agent token called a token route |
| 403 | `not-member` | An agent token called a sharing route, or a non-member called a token route |
| 403 | `team-token-only` | A person called `POST /api/v1/canvases` (ADR-0194) |
| 403 | `team-token-required` | A canvas token called `GET` or `POST /api/v1/canvases`, which need a team token (ADR-0197) |
| 403 | `not-owner` | A member who is not the owner called a token route |
| 404 | `canvas-not-found` | The canvas has no owner yet |
| 404 | `sticky-not-found` | The canvas holds no sticky with that id |
| 404 | `frame-not-found`, `lane-not-found`, `stickies-not-found` | The image area names a frame, a lane, or stickies that the canvas lacks |
| 404 | `snapshot-not-found` | The canvas holds no snapshot with that id (ADR-0210) |
| 404 | `token-not-found` | The canvas holds no active token with that id |
| 404 | `not-found` | The server has no route for this method and path |
| 409 | `token-limit` | The canvas holds 20 active tokens |
| 409 | `canvas-limit` | The issuer of a team token owns the most boards allowed |
| 409 | `board-limit` | A team token already created 100 boards (ADR-0194) |
| 409 | `canvas-full` | The canvas would hold more than 20,000 stickies |
| 409 | `snapshot-limit`, `snapshot-too-large` | The canvas holds 50 snapshots, or the board state is past 8 MiB (ADR-0210) |
| 423 | `sticky-locked` | A person edits or drags the sticky in the app. `heldBy` names them. Try again in a few seconds (ADR-0209). |
| 429 | `rate-limited` | The caller passed a call, write, chat, image, or tutorial progress limit. Wait 10 s, or a minute after an image. |
| 500 | `server-error` | A store failed and logged its error code. Try again later. |
| 503 | `proximity-unavailable` | The server has no proximity service, or it is down, so chat and voice tickets fail. Try again later (ADR-0213). |

A refused write leaves the canvas as it stood. A write checks access again after its body arrives (ADR-0149).

## Event stream

The event stream is a WebSocket that sends JSON text messages. Open it at `GET /api/v1/canvases/{canvasId}/events` with a WebSocket upgrade.

- Send the token in the `Authorization: Bearer` header. The server ignores a token in the URL (ADR-0157).
- A browser cannot set that header. Pass the token as a subprotocol: `new WebSocket(url, ["event-storming.v1", "bearer." + token])`.
- Any member or agent token of the canvas may open a stream. The stream only sends. It never writes to the canvas.
- A refused upgrade gets an HTTP answer with a JSON `error` code and no WebSocket. The codes are 400 `invalid-body`, 401 `invalid-token`, 403 `origin` or `forbidden`, 404 `canvas-not-found`, and 500 `server-error`. A server that is stopping closes the socket with no answer (ADR-0145).

```js
import WebSocket from "ws";

const socket = new WebSocket("ws://localhost:1234/api/v1/canvases/team-board/events", {
  headers: { Authorization: `Bearer ${process.env.AGENT_TOKEN}` },
});
socket.on("message", (data) => {
  const message = JSON.parse(String(data));
  console.log(message.type, message.stickyId, message.actor);
});
```

The first message is a snapshot of every sticky, in `listStickies` order:

```json
{ "type": "snapshot", "stickies": [] }
```

After the snapshot, the server sends one message for each sticky that a write touches. Each change message holds `stickyId` and `actor`. The actor `kind` reads `human` or `agent`. The actor `id` is the person's OpenID Connect subject or the agent token id. If the server cannot tell the writer, the actor reads `{"kind": "human", "id": "unknown"}`.

```json
{ "type": "sticky.added", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
  "sticky": { "id": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b", "kind": "domain-event",
              "text": "Order placed", "x": 120, "y": 80, "createdAt": 1767603600000 },
  "actor": { "kind": "human", "id": "owner-subject" } }
```

```json
{ "type": "sticky.updated", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
  "changes": { "text": "Order confirmed" },
  "actor": { "kind": "agent", "id": "6f1d3c1e-8a52-4b7e-9d0a-2f6c1b4e7a90" } }
```

```json
{ "type": "sticky.deleted", "stickyId": "0b9a8f52-3c1d-4e6f-8a7b-1c2d3e4f5a6b",
  "actor": { "kind": "agent", "id": "6f1d3c1e-8a52-4b7e-9d0a-2f6c1b4e7a90" } }
```

- `sticky.added` holds `note` only when the note is not empty, as `GET /stickies` does (ADR-0102).
- `sticky.updated` holds only the edited fields, with their values, under `changes`. A cleared note reads as `""`.
- Changes from every writer reach the stream: browsers, REST calls, and Yjs agents.
- A change reaches the stream with p95 below 200 ms on a local run.

To check that the stream is alive, send `{"type": "ping"}`. The server answers `{"type": "pong"}`. The server also answers WebSocket protocol ping frames with pong frames. It ignores every other client message.

Close codes:

| Code | Reason | Meaning |
|------|--------|---------|
| 4401 | `access-changed` | The owner revoked the token, or the person lost membership. A role change keeps the stream open (ADR-0084). |
| 4401 | `token-expired` | The token expired |
| 1009 | none | A client message exceeded 1 MiB |
| 1001 | `server-stop` | The server stopped |
| 1011 | `canvas-unavailable` | The server could not load the canvas |

After 4401, do not reconnect with the same token. After 1001 or 1011, wait and reconnect. Each reconnect starts with a fresh snapshot.

## Yjs agents

A JavaScript agent can join the canvas as a Yjs client through `@hocuspocus/provider`. Connect to the root path `/` with the canvas id as the document name. Pass the agent token as the provider `token`.

```js
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky } from "@event-storming/board-model";

const provider = new HocuspocusProvider({
  url: "ws://localhost:1234",
  name: "team-board",
  token: process.env.AGENT_TOKEN,
  onAuthenticationFailed: ({ reason }) => console.error("refused:", reason),
  onClose: ({ event }) => {
    if (event.reason === "invalid-update") provider.destroy();
  },
});
provider.on("synced", () => {
  addSticky(provider.document, { text: "Order placed", x: 120, y: 80 });
});
```

- A viewer token joins read-only. The server drops its updates without a reply.
- Write each sticky as one complete map in one transaction. The `board-model` function `addSticky` does this.
- A client that writes a sticky one field at a time gets refused. Its first update holds an empty map, and an empty map breaks the rules.
- The server refuses an update that breaks a rule. It closes the document for that connection with the reason `invalid-update`. The socket stays open.
- The provider reports close code 1000 for a document close, so read the reason.
- Treat `invalid-update` as final. Stop the provider and start again from fresh state. A reconnect sends the refused state again.
- Revocation and token expiry close the socket with code 4401.

## Update rules

The server checks every write from every writer before the canvas changes (ADR-0020). It checks Yjs updates, REST writes, and imports. A REST write that breaks a rule gets 400 `invalid-sticky`. An import gets 400 `invalid-canvas-file`. A Yjs update gets the `invalid-update` close.

The rules for each sticky that an update touches:

- The document holds two roots at most: the `stickies` map and the `canvas` map.
- The `canvas` map holds only `phase` and `name`. The `phase` key stores the workshop format under its old name (ADR-0198).
- Each sticky is a Yjs map. Its key is a UUID, and its `id` field equals the key.
- `kind` is one of the thirteen kinds. A sticky with no `kind` passes and reads as `domain-event`.
- `text` is a string of at most 500 UTF-16 code units.
- `note`, when present, is a string of at most 500 UTF-16 code units.
- `x` and `y` are finite numbers. `createdAt` is a finite number of 0 or more.
- `batch`, when present, is a UUID (ADR-0194).
- The map holds no other field.
- A deleted sticky passes.

An update may not grow the canvas past 20,000 stickies (ADR-0151).

A Yjs update must not depend on a change that the server has not received. The server refuses such an update with `invalid-update`. A client that stays connected never sends one.

The server checks only the stickies that an update changes. A canvas with old data that breaks a rule still loads. An edit to such a sticky must also fix it. For example, a `PATCH` of `x` on a sticky with 600 characters of text gets `invalid-sticky`. Send valid `text` in the same `PATCH`.

## Limits

| Limit | Value |
|-------|-------|
| Active agent tokens per canvas | 20. Expired and revoked tokens do not count. |
| Team tokens | 20 active per team, each with at most 100 boards (ADR-0194) |
| Stickies per batch | 200 |
| Token expiry | 7 days by default, 6 hours at least, 8,760 hours (12 months) at most |
| Token name | 1 to 64 characters |
| Sticky and chat request body | 8,192 bytes |
| Token and other request bodies | 4,096 bytes |
| Import body | 5 MiB |
| Tutorial progress body | 262,144 bytes |
| Event stream client message | 1 MiB |
| Yjs message | 16 MiB (ADR-0087) |
| Yjs awareness | The `heartbeat` number, a `cursor`, and an `editing` field of up to 100 sticky ids, 40 updates per 10 s (ADR-0150, ADR-0209) |
| Yjs messages per caller | 200 and 4 MiB a second, with a burst of 1,000 or 16 MiB. The server slows a faster sender and drops nothing (ADR-0161). |
| Stickies per canvas | 20,000 (ADR-0151) |
| REST calls per caller | 300 per 10 s, and 100 of them may write |
| Board images per caller | 10 a minute, each at most 4,096 pixels on its longest side (ADR-0203). Snapshot images count too. |
| Snapshots per canvas | 50, each at most 8 MiB of board state (ADR-0210) |
| Sticky text | 500 characters |
| Technology note | 500 characters |
| Concurrent collaborators per canvas | No cap. The tests cover 20, people and agents together. |

Chat allows 10 messages per 10 s per token, across all its canvases (ADR-0117, ADR-0213). To add many stickies, send one import, which counts as one write, or a sticky batch.

## Versioning

`GET /api/v1/version` needs no token. It names the product version and commit, such as `{"product":"0.59.0","commit":"a56ac99"}` (ADR-0215).

Every route sits under `/api/v1`. A change that breaks a client moves to `/api/v2`, and `/api/v1` keeps its behaviour. Additive changes, such as a field in a response, stay in `/api/v1`. Ignore response fields that you do not know.

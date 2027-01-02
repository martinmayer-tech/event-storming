---
title: "Discovery - 0000245-rich-text"
summary: "Raw discovery-pass findings for bundle 5 of the twenty-second goal: rich text, pasted images and files, link previews, tables, and a text paste that turns lines into stickies."
---
# Discovery - 0000245-rich-text

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000245-rich-text, cut from origin/main at 059c8f1f, with the bundle 4 records commit 9ff343d0` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.68.0`. Next minor `0.69.0`. The live server runs 0.64.0 and updates with `deploy/server/update.sh`.
- Last archive: `plan/_archive/0000241-minimap-and-zoom-to-fit-2027-01-02`.
- Backlog: 0000267 (phone board room) stays for bundle 10 (0000265). 0000268 (one selection) stays open. 0000269 (CI fix after the archive) stays open, and the supervisor allows the reopen of bundle 4.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- Bundle rows: 0000245 (rich text), 0000246 (pasted images and files), 0000247 (link previews), 0000248 (tables), 0000249 (lines to stickies). ADR-0237 sets the split.
- Items (ADR-0240) hold five types in one root, with a field table per type (`ITEM_FIELD_RULES`). A new type lands in that table, `INPUT_OWN`, the REST parsers, the MCP schemas, the item layer, and the board image.
- Item text is a plain string of at most 2,000 code points. `itemLayer.ts` draws it with one PixiJS `Text` per item. PixiJS 8.23 supports `tagStyles`, which draws tagged runs on a 2D canvas with no DOM and no script.
- EventStorming stickies draw their text through `fitText` (ADR-0199), which shrinks and clips plain text to the frame.
- The item editor is a textarea over the item. It has no format controls.
- The page has no paste handler. The scene takes a drop only for a sticky kind from the rail.
- The sync server keeps canvases, history, snapshots, and chat in PostgreSQL. `canvases (canvas_id)` is the key that other tables reference with `on delete cascade`. Migrations run in order from `src/sync-server/migrations/`, and each statement may run again.
- `deploy/server/backup.sh` saves the canvas database with `pg_dump` every hour. `offsite.sh` copies the dumps away, and `rebuild.sh` restores them. A table in that database rides every backup, offsite copy, drill, and rebuild with no script change.
- REST bodies are JSON with a cap per route. No route takes raw bytes or serves a stored file.
- The sync server makes no outbound web request to a page address today.
- Search (ADR-0249) reads a list of sources. The item source reads `text`.
- The phone rail scrolls sideways in one row below 640 pixels, so a new rail button adds width and no height.
- CI runs unit tests, Playwright on Chromium, Firefox, and WebKit, and a performance gate against the base commit.
- pnpm is not on this Mac. Vitest and Playwright run from `node_modules/.bin`.
- Constraining ADRs: ADR-0021, ADR-0052, ADR-0149, ADR-0165, ADR-0186, ADR-0189, ADR-0199, ADR-0203, ADR-0214, ADR-0226, ADR-0237, ADR-0240, ADR-0241, ADR-0246, ADR-0249, ADR-0250.

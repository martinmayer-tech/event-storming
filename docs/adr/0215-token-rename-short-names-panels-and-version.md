---
title: "ADR 0215: Rename agent tokens, clip long names on stickies, fix the unavailable Chat panel, and show the version"
summary: "An owner renames a board or team token, and each copy of the name follows or stays as this record says. The author line clips by a per-glyph width table. Chat matches Voice while the proximity service is missing. The page, the sync server, and the board summary show the product version."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0215 - Rename agent tokens, clip long names on stickies, fix the unavailable Chat panel, and show the version

**Decided by:** agent. The human asked on 2026-12-30: "Allow tokens to be renamed. Abbreviate if too long on stickies." The human then reported the Chat panel faults and the missing version on the live server at 0.58.0. The agent chose the design.
**Date:** 2026-12-30

## Context

An owner named an agent token when they made it, and could never change that name (ADR-0197). A mistyped or vague name stayed on every sticky the agent wrote. A token name may hold 64 characters, and the author line on a sticky clipped by a flat width per character. A wide name, such as one in capitals or with emoji, still ran past the sticky's edge or under its reaction pills.

On the live server at 0.58.0, the proximity service was missing. The Voice panel said so plainly. The Chat panel showed a terse alert, kept its message box and counter, and slid partly under the top bar on a narrow window. Neither panel showed which version the server ran, so nobody could tell whether a deploy had landed.

## Decision

### Rename

- Each active or expired token in both lists, the Share panel and the **Agent tokens** page, has a **Rename** action. A revoked token has none.
- `PATCH /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` takes `{"name"}` from the board owner. `PATCH /api/v1/team/agent-tokens/{tokenId}` takes it from a team Owner or Admin. These are the roles that may revoke the token today.
- A new name keeps the rules of a new token. It holds 1 to 64 code points with a visible character. It holds no control character, lone surrogate, or `@`.
- The answer holds the record with no secret. The rename changes no secret, role, expiry, or board.
- No MCP tool renames a token, because the MCP server manages no tokens today.

### What a rename changes in each copy of the name

| Copy of the name | After a rename |
|------------------|----------------|
| The token row | The new name |
| Presence | The new name at once |
| The agent's open sync connections | Close with the cause `renamed` and reconnect under the new name. Its event stream stays open. |
| The people map of each board that names the agent | The new name, written by the server. Stickies, the report, board images, and the PDF read it. |
| New chat messages and history entries | The new name, since each REST call verifies the token again |
| Earlier chat messages and history entries | The old name. They record who spoke or acted at the time. |
| Snapshots | The old name. A snapshot keeps the board as it was. |

If the refresh of one board fails, the server logs `agent-rename-board-failed`. That board shows the old name until the agent next writes there.

### Long names on stickies

- `board-model` keeps a per-glyph width table in `badgeLook.ts`. It errs wide: capitals, `m`, `w`, emoji, and CJK glyphs count more than lower-case letters. The PixiJS page and the image renderer share it, so a board image clips at the same character as the page.
- The author line keeps its `Agent: ` prefix and drops characters from the end until the rest and an ellipsis fit. The room stops before the first reaction pill and the pins, on every sticky kind. On a turned hotspot diamond, the room is the diamond's inner box.
- With no room for one character, an agent's line reads `Agent`, and a person's line draws nothing.
- On the page, the line also takes the larger of the table and the real text measure, so a font that runs wide never overflows.
- A clipped line on the selected sticky gets a focusable note with the whole line in its tooltip and accessible name. The Stickies list shows the whole author line under each sticky, so a screen reader always reads it.

### The unavailable Chat panel

- While the proximity service is missing, Chat reads "Chat is unavailable right now. Everything else on the board still works." in a status line, as Voice does.
- The message box and **Send** turn off, and the counter goes. The box names the status line in `aria-describedby`.
- A failed send still shows as an alert, since the person acted.
- The intros of both panels say "board" and follow one pattern: what the panel carries, then to whom.
- The page measures the top bar, which wraps on a narrow window. The side column starts below it, so no panel slides under it.

### The version

- The build bakes the version from `product.yml` and the short commit into the page. The commit comes from `APP_COMMIT`, which `deploy/server/compose.sh` fills from git, since the images hold no git. A build in a checkout without it asks git.
- The board menu, one click from every board, ends with a muted line such as "Event Storming Canvas 0.59.0 (a56ac99)". The home page shows the same line in its footer.
- `GET /api/v1/version` answers `{"product", "commit"}` with no sign-in and no caching. The commit is null when the build named none.
- `get_board_summary` returns the server's version beside the summary. An older server sends none, and the summary still works.
- The page does not warn that a newer version is ready. That needs polling or a push from the server, which costs more than this change should.

## Alternatives

- **Keep the old name on stickies, and show the new one only in presence.** The human asked for renamed tokens to read right on the board, and the people map is one value per agent.
- **Rewrite history entries and chat messages.** They record who acted at the time, and the chat copies live in the proximity service.
- **Measure every name with the real font in the image renderer.** The renderer runs in Node without the page's fonts, so the page and the image would clip at different characters.
- **A separate About page.** It would take more than one click from a board, and the board menu already holds account and file actions.

## Consequences

- An agent reconnects once after a rename. A sync client sees a brief close with the cause `renamed`.
- A name of narrow letters may clip a little early, because the table errs wide.
- An operator checks a deploy with one curl command, and the board menu shows the same version.
- A deploy that skips `compose.sh` shows no commit, only the version.

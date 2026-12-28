# Changelog (0000183-mcp-board-building, 28 Dec 2026)

**Feature:** MCP board building, facilitation prompts, team tokens, and the Agent tokens page
**Version:** 0.42.0
**PR:** [#211](https://github.com/martinmayer-tech/event-storming/pull/211)

## What changed

- The MCP server adds many stickies at once with `add_stickies`. Events run left to right in the given order, and linked stickies sit near their event (ADR-0194).
- Stickies from one `add_stickies` call land as one batch. The board shows an **Agent changes** bar, where a person selects **Keep** or **Undo** for the whole batch.
- `get_board_summary` returns a compact summary of the board for an LLM's context.
- The MCP server offers six prompts, one per Big Picture step, and two resources: a method guide and the live board summary.
- A team token creates boards with `create_board`, lists them with `list_boards`, and switches with `open_board`. `EVENT_STORMING_CANVAS` is now optional.
- The admin centre gains an **Agent tokens** page. Owners and Admins list and revoke every agent token, and issue team tokens.
- A team token works only on the boards it creates, never as their owner. Its issuer owns those boards.
- The Share panel now says **Agent token name**, with the hint "The agent appears under this name on the board.", and **Token permission**.
- `docs/agent-mcp.md` explains how to connect Claude Code and Claude Desktop to a deployed server with a team token.

## Why

The nineteenth goal ends with an LLM session that helps fill a board while a person reviews what it adds. Bundle 5 needs a session that creates and builds a board of this project's design. Owners and Admins also asked to see and manage agent tokens across the team.

## Deviations

- The roadmap row 0000184 (MCP facilitation prompts) shipped in this run as one bundle with 0000183.
- U10, the bundle 5 path check, passed on its first run, so it has no RED marker.
- The browser spec could not pass on this machine, as the local Keycloak refuses the team API. CI judged it.

## Validation results

- board-model passed 366, canvas-web 778, agent-mcp 201, e2e vitest 173, and sync-server 516 with 112 skipped for PostgreSQL and Keycloak.
- With a local PostgreSQL 16, sync-server passed 619 of 628 with 8 skipped. The one flaky case passed alone twice.

## Skipped phases

None

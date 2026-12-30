# Changelog (0000202-pivotal-event-columns, 30 Dec 2026)

**Feature:** Pivotal event columns
**Version:** board-model 0.29.0, agent-mcp 0.30.0
**PR:** [#232](https://github.com/martinmayer-tech/event-storming/pull/232)

## What changed

- An agent batch stacks a pivotal event's stickies in its own column, as it does for any event (ADR-0204). A hotspot linked to a pivotal event now lines up with it.
- **Tidy up** and `arrange_board` stack a pivotal event's stickies above and below at its x. The next event starts after that column.
- A link to a pivotal event holds only within its own drawn width, as for any event. A sticky in the next column reads as that column's.
- The `add_stickies` and `arrange_board` descriptions, the MCP and API pages, and the contracts no longer name a clear column.

## Why

On the live board, a hotspot linked to the pivotal event "Workshop started" landed one column to its right. The summary then paired it with the next event. ADR-0200 had sent a pivotal event's stickies below into a clear column after it.

## Deviations

- The product version stays 0.50.0, since it follows the highest component version.

## Validation results

- board-model passed 478, agent-mcp 299, canvas-web 874, e2e vitest 173, and sync-server 588 with 115 PostgreSQL and Keycloak cases skipped locally.
- eslint and tsc in five packages pass. CI runs the Playwright suites.

## Skipped phases

None

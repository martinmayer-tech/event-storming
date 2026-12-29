# Changelog (0000199-pivotal-boundaries, 29 Dec 2026)

**Feature:** Pivotal boundaries
**Version:** 0.47.0
**PR:** [#223](https://github.com/martinmayer-tech/event-storming/pull/223)

## What changed

- Each pivotal event draws a dashed dark grey boundary line across the whole board, with or without lanes (ADR-0199).
- The line is 2 screen pixels wide at any zoom, sits under the stickies, and takes no press.
- The Pivotal events lane of ADR-0198 is gone, with its phase shading and edge marks. The **Pivotal events** panel still lists and centres each one.
- Sticky text wraps, breaks long words, shrinks, and ends with an ellipsis, so it stays on its sticky. The edit form keeps the full text.
- Hotspots and opportunities turn their kind line and text 45 degrees with the diamond.
- Lane titles start right of the measured tool rail, so the rail never covers them.
- The MCP prompts and method guide treat a freeform timeline as the norm. Agents add lanes only on request and connectors rarely.
- Agents keep sticky text short: two to five words for a domain event, with detail in a note or a glossary sticky.

## Why

The human said the Pivotal events lane did not follow the book. They asked for a dashed boundary line in place of the book's tape, freeform boards, text that stays on each sticky, and concise text.

## Deviations

- The human first accepted a coloured tape mark under each pivotal sticky, then removed it. The dashed line stands in for the tape.
- The human dropped connectors from a pivotal event to a frame. The lead built them, then reverted them before the push.
- The app has one theme, so the line colour comes from the single token set.

## Validation results

- board-model passed 416, agent-mcp 283, canvas-web 865, e2e vitest 173, and sync-server 575 with 115 PostgreSQL and Keycloak cases skipped locally.
- Local Playwright on Chromium passed `board-objects.spec.ts`.

## Skipped phases

None

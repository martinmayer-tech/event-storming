# Changelog (0000205-formats-that-guide, 30 Dec 2026)

**Feature:** Workshop formats that guide the work
**Version:** board-model 0.32.0, canvas-web 0.53.0, sync-server 0.40.0, agent-mcp 0.32.0, e2e 0.44.0, product 0.53.0
**PR:** [#238](https://github.com/martinmayer-tech/event-storming/pull/238)

## What changed

- Each workshop format has its own guide in board-model: a short list of steps, a grammar of its kinds, and hints from board data (ADR-0207).
- Big Picture reuses six of the workshop steps. Process Modelling has five steps, and Software Design has three.
- A **Guide** dock button shows the progress, such as "3/6", and opens a panel with the grammar legend, the steps, and the hints. The panel works by keyboard and names each part to a screen reader.
- Each step meets its check on the board, or the owner ticks it done. The ticks live in a new `guideDone` workshop key.
- The hints count gaps, such as "12 events have no command" or "3 policies lead to no command", and the stickies outside the format.
- Once every step counts as done, the panel offers the next format. Only a press switches it.
- A selected sticky of a kind outside the format reads "Not in Big Picture" in its edit menu. Nothing refuses it.
- The board summary gives the format guide near its top. The method guide covers all three formats, and every prompt carries the format rule.
- Three prompts join the MCP server: `follow_format`, `process_modelling`, and `software_design`.
- `add_sticky` and `add_stickies` add `formatNote` when a kind lies outside the format. The workshop route gains `guideDone`.

## Why

The human switched a live board through the three formats on 2026-12-30 and saw nothing change but the palette. The human asked why the format is a mode at all.

## Deviations

- The Big Picture guide leaves out kick-off, the reverse narrative, and the wrap-up, since they leave no mark on the board. The Workshop panel still runs them.
- A board carried over from Big Picture may never meet the strict checks of the later formats. The owner's ticks let the group move on.
- Stickies pair by connector, event link, or a distance of 400 pixels, as the board summary reads them.

## Validation results

- board-model passed 536, agent-mcp 313, canvas-web 895, and e2e vitest 173.
- sync-server passed 598, with 115 PostgreSQL and Keycloak cases skipped locally.
- eslint and tsc in five packages pass. `format-guide.spec.ts` passes in Chromium locally, and CI runs the Playwright suites.

## Skipped phases

None

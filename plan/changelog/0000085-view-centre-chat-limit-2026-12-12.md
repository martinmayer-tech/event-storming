# Changelog (0000085-view-centre-chat-limit, 12 DEC 2026)

**Feature:** View centre chat limit
**Version:** 0.24.40 (canvas-web 0.24.29)
**PR:** [#87](https://github.com/martinmayer-tech/event-storming/pull/87). The north-star skill sets the link in its post-merge commit.

## What changed

- A pure `viewCentre` in `viewport.ts` clamps each coordinate of the view centre to the chat limit, 1e10.
- The scene returns that point, so Chat and voice send a valid point at every view.
- The canvas-web contract and the living docs state the rule. ADR-0101 records it.

## Why

At a scale of 0.1 with the pan at its limit, the view centre passed 1e10. The server then refused each chat send and list with 400.

## Deviations

- None.

## Validation results

- The clean clone passed 1178 tests and skipped 1. Playwright passed 40.
- A real-server probe sent and listed chat from the clamped far centre.

## Skipped phases

None.

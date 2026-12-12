# Changelog (0000081-sticky-text-length-unit, 12 DEC 2026)

**Feature:** Sticky text length unit
**Version:** 0.24.36 (agent-mcp 0.16.8)
**PR:** [#83](https://github.com/martinmayer-tech/event-storming/pull/83). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP `add_sticky` and `update_sticky` tools refuse text or a note over 500 UTF-16 code units, with no request.
- The tool descriptions, the OpenAPI spec, and both agent guides name the unit.
- ADR-0097 records the decision.

## Why

The server and the browser count sticky text in UTF-16 code units. The MCP schemas counted code points, so an agent's emoji text passed the tool and failed at the server with `400 invalid-sticky`.

## Deviations

- None.

## Validation results

- The clean clone passed 1168 tests and skipped 1. Playwright passed 40.
- A real-server probe compared the old and new tool on 250 and 300 emoji.

## Skipped phases

None.

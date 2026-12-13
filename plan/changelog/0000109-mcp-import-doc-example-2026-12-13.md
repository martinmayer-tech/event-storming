# Changelog (0000109-mcp-import-doc-example, 13 DEC 2026)

**Feature:** MCP import doc example
**Version:** 0.24.64 (agent-mcp 0.16.12)
**PR:** [#111](https://github.com/martinmayer-tech/event-storming/pull/111). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP guide `import_canvas` example holds a full canvas file. ADR-0125 records the choice.
- The MCP doc guard parses the example with the shared canvas file parser.

## Why

The example lacked `format`, `canvasId`, and `exportedAt`. The server refused it with 400 `invalid-canvas-file`.

## Deviations

- The decisions index reached 806 words. Two older index titles are shorter now.
- The first clean-clone run failed 58 database tests because PostgreSQL was down after a container restart. The rerun passed.

## Validation results

- The clean clone passed 1218 tests and skipped 1. Playwright passed 40.
- A real-server MCP probe imported the guide example.

## Skipped phases

None.

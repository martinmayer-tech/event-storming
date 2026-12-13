---
title: "ADR 0125: MCP import doc example"
summary: "The MCP guide import example holds a full canvas file, and the MCP doc guard parses it."
status: "proposed"
component: "agent-mcp"
version: "0.16.12"
---
# ADR-0125 - MCP import doc example

**Feature:** 0000109-mcp-import-doc-example
**Decided by:** agent
**Date:** 2026-12-13T12:15:59Z

## Context

The MCP guide showed an `import_canvas` call whose file held only `version` and `stickies`. The OpenAPI `CanvasFile` schema and `parseCanvasJson` also require `format`, `canvasId`, and `exportedAt`. The server refused the example with 400 `invalid-canvas-file`.

## Decision

- The example holds a full canvas file with no stickies.
- The guard in `src/agent-mcp/test/docs.test.ts` parses the example file with `parseCanvasJson` from board-model.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Accept a partial file in the parser | The example works as written | It loosens the contract of every import route | The spec requires the fields |
| Fix the text with no guard | Smaller change | The example can drift again | A guard costs one test |

## Consequences

- The guide example imports as written.
- agent-mcp moves to 0.16.12.

## Related ADRs

- ADR-0022 - related-to

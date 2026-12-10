---
title: "Requirement: REQ-002 - MCP canvas file tools"
summary: "MCP tools export the canvas file and import one through the agent REST API."
status: "active"
version: "0.8.0"
---
# Requirement: REQ-002 - MCP canvas file tools

**Feature:** 0000008-agent-mcp
**Source:** US-002
**Priority:** must-have

## User Story

As an agent, I export and import a canvas file through MCP tools, so that I can copy, back up, or seed a canvas.

## Functional Requirements
- Component: agent-mcp, with the configuration and API client of REQ-001.
- `export_canvas` with input `{}` calls `GET /api/v1/canvases/{canvas}/export`.
  - The result holds the canvas file, format version 1, in `structuredContent` and a JSON text copy in `content`.
- `import_canvas` with input `{ file }` calls `POST /api/v1/canvases/{canvas}/import` with `file` as the JSON body.
  - The `zod` schema accepts `file` as a JSON object. A file over 5 MiB as JSON text gets `isError` with no HTTP call.
  - The sync server parses the file with `canvasJson.ts`. The tool does not repeat that parse.
  - The result holds `{ imported, skipped }` from the API.
- A failed API call returns `isError: true` with the text `{status} {error code}`, as in REQ-001.
- Each call sends the token only in the `Authorization: Bearer` header. No output holds the token.
- Test: Vitest integration tests in agent-mcp against a real sync server through `createSyncServer`.

## Acceptance Criteria
- [ ] AC-1: Export and import round trip
  - Given a canvas with 3 stickies and an editor agent token
  - When the agent calls `export_canvas`
  - Then `structuredContent` equals the body of `GET .../export` and holds 3 stickies
  - And `import_canvas` of that file into a second canvas that holds 1 of those ids returns `{"imported": 2, "skipped": 1}`
- [ ] AC-2: Empty canvas export
  - Given a canvas with no stickies
  - When the agent calls `export_canvas`
  - Then the file holds format version 1 and a sticky list of length 0
  - And `import_canvas` of that file returns `{"imported": 0, "skipped": 0}`
- [ ] AC-3: Bad files and viewer imports fail
  - Given a viewer token, an editor token, and a sync server that counts requests
  - When the viewer imports a valid file, and the editor imports a file whose format version reads 2
  - Then the results read `403 read-only` and `400 invalid-canvas-file`, each with `isError: true`
  - And `import_canvas` with `file` as a string, or with no `file`, returns `isError` and adds 0 to the request count
  - And the canvas holds no new sticky

## Dependencies
- REQ-001: the configuration, the API client, and the error mapping
- 0000007-agent-api: the export and import routes
- ADR-0012: the canvas file format, version 1

## Input Validation

- [ ] Input source: the `file` argument of `import_canvas` from the MCP host
- [ ] Allowed character pattern: a JSON object. The sync server checks the canvas file format.
- [ ] maximum length: 5 MiB as JSON text
- [ ] Failure behaviour: a non-object or oversized `file` returns `isError` with no HTTP call. A bad format returns `400 invalid-canvas-file`.
- [ ] Logging policy: logs name the canvas, the tool, and the error code. They never show file content or the token.

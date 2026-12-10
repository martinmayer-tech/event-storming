---
title: "Requirement: REQ-003 - MCP change feed"
summary: "A get_changes tool returns the sticky changes after a cursor from a bounded buffer that the event stream fills."
status: "active"
version: "0.8.0"
---
# Requirement: REQ-003 - MCP change feed

**Feature:** 0000008-agent-mcp
**Source:** US-003
**Priority:** must-have

## User Story

As an agent, I read the sticky changes since my last call, so that I react while humans edit.

## Functional Requirements
- Component: agent-mcp, with `ws` 8.23.2 for the event stream.
- At start, the server opens `/api/v1/canvases/{canvas}/events` with the token in the `Authorization: Bearer` header. It never uses `?token=`.
- The server drops the snapshot message. Each later `sticky.added`, `sticky.updated`, and `sticky.deleted` message enters the buffer.
- The buffer gives each event a sequence number. Numbers start at 1 and rise by 1 for the life of the process.
- The buffer holds at most 1,000 events. A new event past that cap drops the oldest one.
- `get_changes` takes `{ after?, waitMs? }`.
  - `after` an integer of 0 or more. An omitted `after` reads as 0.
  - `waitMs` an integer from 0 to 30,000. The default reads 0.
- `get_changes` returns `{ events, cursor, gap }`.
  - `events` holds each buffered event with a sequence above `after`, oldest first, as `{ seq, type, stickyId, actor, sticky?, changes? }`.
  - `cursor` holds the sequence of the last returned event. With no events, it holds the highest sequence so far, or 0.
  - `gap` reads true when the buffer dropped an event above `after`, or the stream reconnected after `after`.
  - `gap` also reads true when `after` exceeds the highest sequence, as after a process restart.
- With no event above `after` and a `waitMs` above 0, the call waits. It returns when an event arrives or `waitMs` ends.
- A lost stream reconnects with backoff of 1 s, doubling to at most 30 s. A good open resets the backoff to 1 s.
- A close with code 4401 stops reconnects. Each later `get_changes` returns `isError: true` with the text `401 access-lost`.
- A refused upgrade with 401 `invalid-token` also stops reconnects and gives `401 access-lost`.
- Stream errors go to stderr with the canvas and the close code. No output holds the token.
- Test: Vitest integration tests in agent-mcp against a real sync server through `createSyncServer`. Buffer and backoff unit tests use fake timers.

## Acceptance Criteria
- [ ] AC-1: Cursor, empty feed, and long poll
  - Given a running MCP server on a canvas with no changes since start
  - When the agent calls `get_changes` with no input
  - Then the result reads `{"events": [], "cursor": 0, "gap": false}`
  - And after a browser adds a sticky, `get_changes {after: 0}` returns 1 `sticky.added` event with `seq` 1 and the human actor, and `cursor` 1
  - And `get_changes {after: 1}` returns no events and `cursor` 1
  - And `get_changes {after: 1, waitMs: 5000}` returns the next change within 200 ms of the write
  - And with no write, `get_changes {after: 1, waitMs: 300}` returns no events after 300 to 500 ms
- [ ] AC-2: Buffer cap and gaps
  - Given a buffer that receives 1,005 events
  - When the agent calls `get_changes {after: 0}`
  - Then the result holds exactly 1,000 events, with `seq` 6 to 1,005, `cursor` 1,005, and `gap: true`
  - And `get_changes {after: 5}` returns `gap: false`, while `{after: 2000}` returns `gap: true`
  - And after the sync server drops the stream and the client reconnects, `get_changes` from an earlier cursor returns `gap: true`
  - And reconnect attempts wait 1, 2, 4, 8, 16, 30, and 30 s
  - And `waitMs` of 30,001 or -1 returns `isError` with no change to the buffer
- [ ] AC-3: Lost access ends the feed
  - Given an open change feed with an agent token
  - When the owner revokes the token and the stream closes with code 4401
  - Then the next `get_changes` returns `isError: true` with text `401 access-lost`
  - And the server makes 0 reconnect attempts over the next 5 s
  - And stdout, stderr, and every tool result hold the token 0 times

## Dependencies
- REQ-001: the configuration, the token handling, and the error format
- 0000007-agent-api: the event stream, its message types, and close code 4401
- `ws` 8.23.2 (already in the lockfile)

## Input Validation

- [ ] Input source: `get_changes` arguments from the MCP host, and JSON messages from the event stream
- [ ] Allowed character pattern: `after` an integer of 0 or more. `waitMs` an integer from 0 to 30,000. The buffer drops a stream message of an unknown type.
- [ ] maximum length: 1,000 events in the buffer and in one result
- [ ] Failure behaviour: a bad argument returns `isError`. A message that fails JSON parse goes to stderr as `bad-message` and the feed goes on.
- [ ] Logging policy: logs name the canvas and the close code. They never show the token or sticky text.

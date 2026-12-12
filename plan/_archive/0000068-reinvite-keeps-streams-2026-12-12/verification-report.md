---
title: "Verification Report - 0000068-reinvite-keeps-streams"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000068-reinvite-keeps-streams

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys.
- The owner `own` claimed canvas `c1` and invited `ed@x.io` as editor. The editor `ed` then opened the canvas.
- The `agent-mcp` change feed held an event stream open with the editor's token.
- The same probe ran against the `origin/main` copies of `access.ts`, `api.ts`, `index.ts`, and `events.ts`.

## Run

1. New code: a re-invite of `ed@x.io` as editor answered 200 with the member body. The feed read stayed open with no close.
2. New code: a role change to viewer answered 200. The feed stayed open, with no 4401.
3. New code: `DELETE /members/ed` answered 204. The feed then closed with 4401, and the next read gave 401 `access-lost`.
4. Old code: the same-role re-invite answered 200 and closed the feed with 4401. A REST read with the same token still answered 200.
5. Old code: the role change also closed the feed with 4401.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Store test on memory and PostgreSQL | verified | `src/sync-server/test/access.test.ts:141`. Step 1. |
| REQ-001 AC-2 | HTTP probe and route test | verified | Steps 1 and 4. `src/sync-server/test/api.test.ts:222`. |
| REQ-002 AC-1 | Stream probe and stream test | verified | Steps 2, 3, and 5. `src/sync-server/test/events.test.ts:458`. |

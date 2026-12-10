# Verification report - Long poll early wake

**Feature:** 0000020-long-poll-early-wake

## What ran

- A `tsx` script built a change feed from `src/agent-mcp/src/changeFeed.ts` with a stub stream, on real timers.
- The script made 200 quiet `read(0, 20)` calls and timed each with `performance.now()`.
- The script then started a `read(0, 5000)` call and sent one event after 50 ms.
- The script closed the feed at the end.
- The `agent-mcp` package ran `test/changes-tool.test.ts` 6 times against a real sync server.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| AC-1: a quiet wait never ends before `waitMs` | CLI script | verified | 200 quiet waits of 20 ms. None ended early. The shortest took 20.116 ms. The 300 ms bound in `changes-tool.test.ts` held in 6 of 6 runs. |
| AC-2: an event still ends the wait at once | CLI script | verified | A 5,000 ms wait returned after 50.7 ms with 1 event. |

Not verifiable: none.

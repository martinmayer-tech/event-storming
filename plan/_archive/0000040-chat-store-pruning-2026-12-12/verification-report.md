---
title: "Verification Report - 0000040-chat-store-pruning"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000040-chat-store-pruning

## Started

- A sync server from `createSyncServer` with memory storage and test keys, on a free port. A `tsx` script in the scratchpad sent real HTTP requests, then stopped it.
- The same script built the real chat store with a fake clock, because no live run can wait 24 h.

## Run

1. `ada` sent 11 chat messages to one canvas over HTTP and read them back.
2. The script added one message on each of 20,000 canvases, from 50 senders, and read the store size and the heap.
3. It moved the clock past 24 h and one sweep, made one `list` call, and read the size, the heap, and the sweep time.
4. It sent one more message to a dropped canvas and read the size again.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Module run with a fake clock | verified | 20,000 canvases took about 9.3 MiB of heap. One `list` call after 24 h swept all of them in 10.3 ms. The store then held 0 canvases, and the heap fell back to within 19 KiB. |
| REQ-001 AC-2 | HTTP API and module run | verified | Over HTTP, sends 1 to 10 answered 201 and the 11th answered 429. In the module run, the next send after the window left 1 sender out of 19,999. |
| REQ-001 AC-3 | Module run | verified | The dropped canvas answered its cursor from the floor. The next message took a `seq` above every earlier one on that canvas. |

## Observation

- A `list` call does not drop idle senders. They leave at the next send. `src/sync-server/docs/interface-contract.md` now says so.

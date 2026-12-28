# REQ-001: Agent batches and the timeline layout

## Acceptance criteria

- AC-1: a sticky may hold a `batch` UUID. The update check refuses any other value, and exports leave the field out.
- AC-2: `parseStickyBatch` reads 1 to 200 stickies with an optional event link, and refuses an unknown key or a bad link.
- AC-3: `layoutTimeline` places events left to right after the rightmost event, and stacks linked stickies near their event.
- AC-4: `addStickyBatch`, `keepBatch`, and `undoBatch` each run in one transaction, and the sticky cap holds.

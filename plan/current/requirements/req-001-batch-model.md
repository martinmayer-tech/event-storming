# REQ-001: One agent batch holds stickies, lanes, frames, and connectors

## Acceptance criteria

- AC-1: a batch body takes `stickies`, `lanes`, `frames`, and `connectors`. Each sticky, lane, and frame may carry a client `key`.
- AC-2: a connector names each end by a key of the same batch or by the id of a sticky on the board.
- AC-3: a sticky names its lane by a lane key of the same batch or by the name of a lane on the board. The layout gives each lane its own row, and events keep one time order across lanes.
- AC-4: people and systems stack above their event, and hotspots, opportunities, and other linked kinds stack below it. No two placed stickies overlap.
- AC-5: a pivotal event gets an empty column after it, and its own stickies below sit in that column.
- AC-6: every object the batch writes keeps the batch id. Undo deletes all of them in one transaction.
- AC-7: a domain event takes `pivotalLabel`, 1 to 80 code points, which marks it pivotal. Clearing the flag clears the label in the same write.

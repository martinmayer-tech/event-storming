# REQ-001: board-model saves, loads, draws, and compares snapshots

## Acceptance criteria

- AC-1: `snapshotState` copies the board document. It leaves out the ballots before the reveal and the reactions while the facilitator hides them.
- AC-2: `loadSnapshot` reads a stored state into a document that every board reader accepts.
- AC-3: `boardImageInputOf` gives the shared renderer the board, the author names, and the reaction pills, with no pill while reactions hide.
- AC-4: `diffStickies` lists the stickies added, removed, moved, and changed between two boards, with the changed fields.
- AC-5: `compareSvg` draws the later board with a mark on each change, and a ghost where a sticky went.

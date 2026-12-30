# REQ-004: An agent's tidy lands as one undoable batch

## Acceptance criteria

- AC-1: `POST /arrange` records the old and new place of each sticky, lane, and frame it moves under one batch id, and returns the id.
- AC-2: the History panel lists the tidy with its author, and Undo puts back each object that still sits where the tidy put it.
- AC-3: the update check allows a live connection only to delete a moves record, never to add or change one.
- AC-4: `arrange_board` returns the batch id, and its description says a person can undo the tidy as one step.

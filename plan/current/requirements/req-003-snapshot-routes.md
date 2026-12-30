# REQ-003: REST routes save, list, read, export, compare, and delete snapshots

## Acceptance criteria

- AC-1: `POST /snapshots` saves the live board for an owner, an editor, or an editor token. A viewer gets 403 `read-only`.
- AC-2: `GET /snapshots` lists the snapshots newest first, with `canDelete` for the caller. `GET /snapshots/{snapshotId}` gives the board as JSON.
- AC-3: the image, report, and export routes of a snapshot answer as the live board's routes do, from the shared code.
- AC-4: `GET /snapshots/compare` answers the diff of two snapshots. `GET /snapshots/{snapshotId}/state` gives a person the stored state.
- AC-5: `DELETE /snapshots/{snapshotId}` lets the owner or the saver delete. Any other member gets 403 `forbidden`.

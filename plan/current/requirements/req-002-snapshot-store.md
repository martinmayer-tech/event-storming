# REQ-002: the sync server stores snapshots per canvas

## Acceptance criteria

- AC-1: migration 011 adds `canvas_snapshots`, with a cascade on the canvas. A memory store serves memory mode and tests.
- AC-2: a canvas holds at most 50 snapshots, and a snapshot at most 8 MiB. A save past either limit gets 409.
- AC-3: a change of the workshop step saves an automatic snapshot named after the step that ended. It skips a board that the newest snapshot already holds. At the cap it replaces the oldest automatic snapshot.

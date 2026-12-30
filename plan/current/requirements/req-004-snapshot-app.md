# REQ-004: the app saves, lists, opens, exports, and compares snapshots

## Acceptance criteria

- AC-1: the History panel holds a Snapshots section. An editor or owner names and saves a snapshot there.
- AC-2: each row opens the snapshot read-only in a dialog, drawn by the shared renderer, with zoom and the four exports.
- AC-3: a person picks two snapshots and sees the changes as a marked picture and as lists of added, removed, moved, and changed stickies.
- AC-4: every control works by keyboard, each dialog traps focus and gives it back, and axe-core finds no violation.

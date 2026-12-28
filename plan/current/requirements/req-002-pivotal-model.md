# REQ-002: A pivotal event carries no phase label

## Acceptance criteria

- AC-1: a sticky read from the board holds no `pivotalLabel`, and an export writes none.
- AC-2: a write that sends `pivotalLabel` still marks the event pivotal and stores no label text.
- AC-3: a board that holds an old label still passes the schema check. Any write to the pivotal flag deletes the old label.

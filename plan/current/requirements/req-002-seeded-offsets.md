# REQ-002: Agent stickies take small seeded offsets

## Acceptance criteria

- AC-1: each sticky the layout places moves by an offset of at most 12 pixels across and 10 down or up.
- AC-2: the batch id seeds the offsets, so the same batch on the same board gives the same layout.
- AC-3: two stickies overlap by at most 16 pixels across and 12 down, so no sticky covers most of another's text.
- AC-4: a sticky with a given x and y keeps it exactly.

# REQ-003: Tidy up keeps a tight grid with no overlap

## Acceptance criteria

- AC-1: Tidy up and arrange_board place every sticky in aligned columns with 16 pixel gaps and no offsets.
- AC-2: no two stickies overlap after a tidy, pivotal events included.
- AC-3: a second tidy writes nothing.
- AC-4: nothing calls the tidy unless a person or an agent asks for it.

# REQ-003: A new pivotal event takes a free column

## Acceptance criteria

- AC-1: a new route adds a pivotal event after a given event in a column that no sticky of any lane holds.
- AC-2: when later stickies block that column, they and the frames past it move right in the same write.
- AC-3: the new event and the moves form one batch, which a person undoes as one step from the History panel.
- AC-4: `add_pivotal_event` calls the route, and its description says how it makes room.

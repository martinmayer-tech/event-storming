# REQ-002: People see each other's cursors move smoothly

## Acceptance criteria

- AC-1: the app sends the pointer in board units through one pacer. The pacer keeps the heartbeat, the edit state, and the cursor within 36 updates in 10 s.
- AC-2: each other person's cursor shows with their name and a stable colour. It eases from its last point to the next over one send interval.
- AC-3: with reduced motion on, a cursor moves to its new point at once.
- AC-4: a cursor hides after a short idle time and when the pointer leaves the canvas.

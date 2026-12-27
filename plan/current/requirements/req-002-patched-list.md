# REQ-002: A change renders only what it changes

Each Yjs change read every sticky and rendered the whole page and list. Each zoom rendered the whole page.

## Acceptance criteria

- AC-1: the sticky list patches by id from the deep events. An edit gives the changed sticky a new object, and every other sticky keeps its own.
- AC-2: the scene skips each sticky whose object it drew last.
- AC-3: React memoises each **Stickies** row, and rows out of view skip layout and paint. Each row keeps its accessible names.
- AC-4: the zoom readout subscribes to the scale itself.
- AC-5: page handlers read one sticky by id, and the open tutorial reads the canvas at most once a frame.

# REQ-003: The agent API offers format routes

## Acceptance criteria

- AC-1: `GET` and `PUT /api/v1/canvases/{canvasId}/format` read and set `{ format }`.
- AC-2: the `/phase` routes keep working and the OpenAPI file marks them deprecated.
- AC-3: the canvas list holds `format`, and keeps `phase` as a deprecated copy.

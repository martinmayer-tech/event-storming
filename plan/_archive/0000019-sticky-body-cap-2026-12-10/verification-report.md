# Verification report - Sticky body cap

**Feature:** 0000019-sticky-body-cap

## What ran

- An in-process sync server from `src/sync-server/src/index.ts`, on a random port, with the test key verifier.
- A Hocuspocus provider signed in as the canvas owner, to claim the canvas.
- The owner issued an editor agent token through `POST /api/v1/canvases/{id}/agent-tokens`.
- A Python 3 client sent every sticky body with `json.dumps`, which escapes each non-ASCII character as `\uXXXX`.
- The script stopped the provider and the server at the end.

## Results

| Criterion | Method | Outcome | Observation |
|-----------|--------|---------|-------------|
| AC-1: escaped 500-character text and note | HTTP API | verified | `POST` of 3,981 bytes gave 201. `POST` of 6,059 bytes, with every character escaped, gave 201 with 500 characters stored. `PATCH` of 6,024 bytes gave 200. |
| AC-2: a body over 8,192 bytes | HTTP API | verified | `POST` of 8,392 bytes gave 400 `{"error":"body-too-large"}`. A `GET` then listed 2 stickies, the two accepted creates only. |
| AC-3: other routes keep 4,096 bytes | HTTP API | verified | `POST` of 4,097 bytes to the agent-token route gave 400 `{"error":"body-too-large"}`. |

Not verifiable: none.

---
title: "Verification Report - 0000066-far-sticky-export"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000066-far-sticky-export

## Started

- A scratch `tsx` probe started a real sync server on the memory store, with local test keys.
- A Yjs client seeded a hotspot at x 2e8 and y -3e8, as an older canvas holds. REST added a second sticky at x 5 and y 6.
- REST exported the canvas and imported the file into a second canvas.
- The same probe ran against the `origin/main` copy of `canvasJson.ts`.

## Run

1. New code: `GET /stickies` listed the far sticky at x 200,000,000 and y -300,000,000.
2. New code: `GET /export` answered 200. The file held the far sticky at x 100,000,000 and y -100,000,000.
3. New code: `POST /import` on the second canvas answered 200 with 2 imported. The copy listed both stickies, the far one at the range edge.
4. Old code: the export held x 200,000,000. The import answered 400 `invalid-canvas-file`, and the copy held no sticky.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | Unit test and HTTP probe | verified | Steps 1 and 2. `src/board-model/test/canvas-json.test.ts:290`. |
| REQ-001 AC-2 | Unit test and HTTP probe | verified | Steps 3 and 4. `src/board-model/test/canvas-json.test.ts:290`. |

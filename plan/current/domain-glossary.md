---
title: "Domain Glossary - Infinite canvas and performance"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.3.0"
---
# Domain Glossary - Infinite canvas and performance

**Feature:** 0000003-infinite-canvas
**Version:** 0.3.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas | One infinite surface that holds one EventStorming map. A canvas id names it. | board, map | board-model, sync-server, canvas-web |
| Sticky | One note on a canvas, with a kind, text, and a position | sticky note, element | board-model, canvas-web |
| Canvas point | A position in canvas units. Sticky positions use canvas points. | world point | canvas-web |
| Screen point | A position in CSS pixels inside the canvas area | client point | canvas-web |
| View | The pan offset and zoom scale of one browser. It never syncs. | viewport, camera | canvas-web |
| Pan | A move of the view in screen pixels | scroll | canvas-web |
| Zoom | A change of the view scale about one screen point | scale | canvas-web |
| Culling | Hiding stickies that sit outside the view, so they cost no draw time | | canvas-web |
| Level of detail | Drawing less of each sticky at low zoom. Below 50%, stickies show no text. | LOD | canvas-web |
| Frame interval | The time between two animation frames, from `requestAnimationFrame` | frame time (GPU suite) | e2e |
| Render time | The time the scene takes to draw one frame, from the `canvas-render` measure | frame time (CI suite) | canvas-web, e2e |
| CI frame time | The 10% trimmed mean of render times over one run, in milliseconds. The CI suite takes the median of 9 runs. | `frameTimeMs` | e2e |
| Noise floor | The rise over baseline that the CI gate ignores. Sync latency has 1 ms, and frame time has 0 ms. | | e2e |
| Sync latency | The time from a sticky added in one client to its display in another | | e2e |
| Baseline | The stored metrics that the CI gate compares each run against | | e2e |
| Seed script | A Node script that fills a canvas with stickies for the performance suites | | e2e |

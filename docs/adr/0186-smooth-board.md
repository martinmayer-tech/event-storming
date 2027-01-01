---
title: "ADR 0186: A smooth board that draws only what shows"
summary: "The board patches its sticky list by id, renders only what changed, and makes each sticky's parts on its first show. The Performance gate now measures the main thread too."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0186 - A smooth board that draws only what shows

**Feature:** 0000170-smooth-board
**Decided by:** the agent, from the human's request for a smooth, responsive board
**Date:** 2026-12-27T17:10:00Z

## Context

The human asked for a board that feels smooth and responsive. They also set a rule: draw effects only on visible elements.

A read-only audit of main found eight costs past the scene draw. The addChildAt guard of ADR-0184 had fixed the first. The rest were these:

- Each Yjs change read every sticky with `listStickies`, which rendered the page and the whole **Stickies** list again.
- Each wheel zoom rendered the whole page for the zoom readout.
- Each sticky took presses through its shape and labels, with no hit area.
- Each pan or wheel event culled all stickies, so visibility flips rebuilt the render group most frames.
- The dot grid repainted the full window on each pan.
- Each sticky built its own shape geometry and three text objects, on screen or not.
- One 895 KB script held every page, so the home page loaded PixiJS too.

The Performance gate timed `pixi.render()` alone (ADR-0009, ADR-0027). It missed event handlers, Yjs observers, React renders, style, and layout. It also signed in with the **Stickies** panel open, so every phase drew 2,000 list rows.

## Decision

### The Performance gate measures the main thread

- The scenario opens the board with the **Stickies** panel shut. It opens the panel to count the seeded stickies, then shuts it.
- Two phases follow the three frame-time phases at 100%. In `remote-pan`, a second Node client edits 20 stickies a second while the page pans. Edits alternate between a sticky in view and one far off screen. In `panel-remote`, the page opens the **Stickies** panel, then pans under the same edits.
- A collector in the page records each input event's latency, from its time stamp to a task posted from the next animation frame. Events in one frame share that end, as Event Timing has it. It also records long tasks.
- Three measures come from the two new phases:
  - `inputLatencyMs`, the 95th percentile of every input latency
  - `blockingTimeMs`, the sum of each long task's time past 50 ms
  - `panelOpenMs`, the time from the press of **Stickies** to the frame after the list holds every sticky
- These measures compare with the base on the same runner only, as runners differ too much for a stored value. A measure fails when it rises past 10% and past its floor. The floors are 8 ms for input latency and 100 ms for the other two.
- The frame-time measure keeps its three phases, so the stored baseline keeps its meaning.
- The report adds a **Main thread** table. `ci-main-thread.json` holds each run's figures per phase.

### The sticky list patches by id

- `stickyStore.ts` reads the ids that each deep event names and reads those stickies alone with `getSticky`. Every other sticky keeps its object.
- An edit keeps every place in the list. An add, a delete, or a new creation time sorts the list again with `compareStickies`.
- The scene skips each sticky whose object it drew last, so a remote edit of one sticky updates one node.
- React memoises each **Stickies** list row, and every row shares one stable set of actions. A remote edit renders that row alone.
- Rows out of view take `content-visibility: auto`, so the browser skips their layout and paint. Each row stays in the accessibility tree.
- React memoises the pain points panel, which gets a stable select handler.
- Page handlers read one sticky with `getSticky` in place of a full list and sort.
- The open tutorial reads the canvas at most once a frame.

### The zoom readout renders alone

- The scale lives in a small store outside React state. The zoom control subscribes to it, so a zoom renders the control and not the page.

### The scene draws only what shows

- Each sticky's container always exists, so list order and hit tests hold. Its shape appears on its first show. Its labels and note marker appear on its first show at a scale with labels.
- At 10% zoom, which shows every sticky, no sticky makes its labels.
- Shadows already came from one atlas for shown stickies (ADR-0184). The shadow pass now walks the shown set, not every sticky.
- Each kind shares one shape path, plain or with the selected edge, through a PixiJS `GraphicsContext`. The note tag shares one too.
- Kind labels and the "T" tag stay `Text`. PixiJS already shares one texture for each text and style, so `BitmapText` would gain little.
- Each sticky takes presses through one rectangle hit area, with `interactiveChildren` off. A drag pan turns off the sticky layer's hit test until the button comes up.

### The cull and the view run once a frame

- A cull covers 400 screen pixels past the view, up from 100. The scene culls again only when the view and its 100 px margin leave that reach. It also culls again when the reach covers four times the area that a new cull needs, as after a zoom in.
- A sticky shows or hides only when its state changes, so a pan inside the reach rebuilds no render group.
- A pointer pan or a wheel moves the layer at once. The cull, the grid, the labels, the overlay, and the zoom readout then wait for the next frame. Buttons and keys apply all of it at once.

### The dot grid moves by a transform

- The grid is its own layer inside the board surface. It reaches one cell past each edge, and a pan moves it by a transform of less than a cell. The compositor applies that with no repaint.
- Only a zoom changes the cell size, which repaints the layer.

### Antialiasing on software renderers

- The scene asks a probe WebGL canvas for its renderer name before it starts. On SwiftShader, llvmpipe, or another software renderer, it draws without antialiasing, as multisampling costs the CPU there.

### Pages load as their own chunks

- `main.tsx` imports the board, team, account, and home pages by dynamic import. Each import starts once the page reads the path, beside the sign-in.
- The home page no longer loads PixiJS. The panels inside the board stay in its chunk, since each is small beside PixiJS.

### Delete and a new sticky off screen

- Delete, or Backspace on a Mac keyboard, on the Canvas view deletes the selected sticky. It uses the delete undo of ADR-0056, so Ctrl+Z brings it back. A key in the sticky's text field or in its edit menu deletes nothing, and a viewer's key deletes nothing.
- A new sticky that lands outside the clear area pans into it. That covers Tab and Enter on the board, **Duplicate**, the rail, a drop, and the add form. The pan is the least that brings the sticky in, and the zoom stays. A sticky in view moves nothing.

## Results

The figures come from the paired gate on the agent's Mac, with SwiftShader in headless Chromium. Each side ran five scenarios in ABBA order.

| Measure | Main | This change | Ratio |
|---------|------|-------------|-------|
| Frame time, trimmed mean of `pixi.render()` | 0.2570 ms | 0.1222 ms | 0.476 |
| Input latency, 95th percentile | 49.7 ms | 26.9 ms | 0.541 |
| Blocking time | 30.0 ms | 0.0 ms | 0.000 |
| Stickies panel open | 122.4 ms | 57.0 ms | 0.466 |
| Sync latency, median, head runs only | 0.2455 ms | 0.2340 ms | not paired |

A run of main against main gave a frame-time ratio of 0.976, input latency 49.6 and 49.2 ms, and panel open 122.7 and 116.3 ms. That spread sits well inside each floor.

The main script fell from 895 KB to 449 KB. The board chunk of 409 KB loads beside the sign-in.

The CI figures for this change are in the Performance gate report of its pull request.

## Consequences

- A remote edit costs the page one sticky, one row, and one node, whatever the canvas size.
- The last row passed the frame-time gate at a ratio of 1.084. This change halves the paired frame time, so later rows have room.
- The gate now fails a change that slows input, blocks the main thread, or slows the **Stickies** panel.
- Each scenario runs two more phases, which adds about 20 seconds per run.
- A scene test that reads a sticky's parts must show that sticky first. The test fake gains `GraphicsContext`.

## Alternatives considered

- **A virtual list for the Stickies panel.** It would render only the rows in view. Tests and assistive tech read every row by name, so the list keeps every row and skips only layout and paint.
- **A full `requestAnimationFrame` queue for every view change.** Tests and keys expect a button press to show at once, so only pointer and wheel input waits for the frame.
- **The PixiJS culler.** It culls every frame, which flips visibility as often as before.
- **BitmapText for labels.** The kind labels already share textures, and each sticky has its own text. A bitmap font would add a font atlas for little gain.

## Revision

**Date:** 2027-01-01, for 0000230-touch-pan

The pack's consistency check reads the decider from a line in the agent form. The agent made this decision, as the line above says.

**Decided by:** agent

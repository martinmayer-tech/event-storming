---
title: "ADR 0025: Keyboard access and kind shapes"
summary: "A focusable Canvas view region takes pan and zoom keys, and a Move mode in the Stickies list nudges a sticky by keyboard. Panels take focus on open and close on Escape. Each sticky kind gains its own outline shape. axe-core checks run in Playwright through @axe-core/playwright, a test-only dependency."
status: "accepted"
component: "canvas-web"
version: "0.11.0"
---
# ADR-0025 - Keyboard access and kind shapes

**Feature:** 0000011-accessibility
**Component:** canvas-web
**Decided by:** agent
**Date:** 2026-12-10T19:22:40Z

## Context

The north star asks for Playwright keyboard tests of every canvas action. It asks that axe-core report zero serious or critical WCAG 2.2 AA issues. It also asks that colour never act as the only cue for a sticky kind.

Release 0.10.0 falls short in four places.

- The Pixi canvas carries `aria-hidden`. Pointer drag and the wheel pan the view, and no key does.
- A sticky moves by drag, or through the X and Y fields of the edit form. No arrow key nudges it.
- Share, History, and Pain points keep focus on their toggle when they open. Escape closes none of them.
- Domain event, command, and read model share one 160 by 100 rectangle. Policy and external system share one 220 by 100 rectangle. Below 50% zoom the labels hide, so colour alone tells these kinds apart.

ADR-0002 chose PixiJS. ADR-0006 set the style table. ADR-0008 set culling and the label limit for 2,000 stickies. ADR-0009 set the frame-time baseline.

## Decision

### Keyboard view

This section serves REQ-001.

- `StickyScene` wraps the Pixi canvas in a focusable region with `role="region"`, the name "Canvas view", and `tabIndex` 0. The canvas element keeps `aria-hidden`.
- With the region focused, an arrow key pans the view by 50 screen pixels. Shift with an arrow pans by 200.
- "+" or "=" zooms in, "-" zooms out, and "0" resets the view. Each key takes the same step as its zoom button.
- The keys act only while the region holds focus. The region calls `preventDefault` on each key it handles, so the page does not scroll.
- The region shows the global `:focus-visible` outline.
- `SceneControls` gains `panBy(dx, dy)`, next to `zoomBy` and `reset`. It calls `panBy` in `viewport.ts`.

### Keyboard move

This section serves REQ-002.

- Each sticky in the **Stickies** list gains a **Move** button for editors, before **Edit**. Its accessible name reads "Move {Kind}: {text}", as the Edit and Delete names do.
- A press starts move mode and sets `aria-pressed` to true. One sticky at most holds move mode.
- An arrow key nudges the sticky by 10 canvas pixels. Shift with an arrow nudges it by 50.
- Enter, Escape, or a blur ends move mode. Focus stays on the **Move** button.
- Each nudge writes `x` and `y` through `updateSticky`, the call that ends a drag. The role check and the server update check stay as they are.
- A polite live region reads "{Kind} {text} at x {x}, y {y}". It never reads a note. It carries `aria-live="polite"` and no `status` role, so the connection line stays the only status.
- A viewer gets no **Move** button.

### Panel focus

This section serves REQ-003.

- Each panel holds an `h2` heading with `tabIndex` -1, which labels the panel. Share gains "Sharing", Pain points gains "Pain points", and History keeps "History".
- Opening a panel from its toggle moves focus to its heading.
- Escape inside an open panel closes it and returns focus to its toggle. The toggle's `aria-expanded` turns false.
- Escape inside the sticky edit form acts as **Cancel**. Focus returns to the **Edit** button, as **Cancel** does today.

### Kind shapes

This section serves REQ-004.

- Each entry in `STICKY_STYLES` gains `outline`, one of `rectangle`, `arrow`, `cut-top`, `rounded`, or `hexagon`.
  - Domain event: `rectangle`.
  - Command: `arrow`, a rectangle with a point on its right edge.
  - Read model: `cut-top`, a rectangle with both top corners cut.
  - Policy: `rounded`, a wide rectangle with rounded corners.
  - External system: `hexagon`, with both side edges pointed.
  - Actor, aggregate, and hotspot take `rectangle` and keep their own size. Hotspot keeps its 45 degree turn.
- A pure function `outlinePoints(style)` gives the polygon of each outline in sticky pixels. The scene and the legend both read it.
- No two kinds share an outline and a size.
- The scene draws each outline as one Graphics path at every zoom. Culling stays as it is. Labels still hide below 50%.
- The legend draws the same outline as a small SVG swatch beside each name. The swatch holds no text.
- The sticky layer becomes a Pixi render group (`isRenderGroup: true`). The GPU then applies the pan and zoom transform, and the CPU skips a per-sticky transform update on each frame.
  - P2 measured the outlines alone at a frame-time ratio of 1.188 against the ADR-0009 baseline. The gate allows 1.10.
  - With the render group, the same run measured 0.3100 ms, a ratio of 0.345.

Render group options:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Render group for the sticky layer (chosen) | Pan and zoom move to the GPU. One flag, no new code path. | Pixi 8 feature, so a Pixi downgrade would lose it | Brings the outlines well inside the gate |
| Keep rectangles for five kinds | No frame-time cost | Colour stays the only cue below 50% zoom | Fails the north-star accessibility bar |
| Raise the frame-time baseline | No code change | Hides a real regression, against ADR-0009 | Weakens the gate |

### Automated checks

This section serves REQ-005.

- `src/e2e/tests/a11y.spec.ts` runs axe-core through `@axe-core/playwright` 4.14.1. It checks tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa`.
- The spec covers each app page state and fails on any serious or critical violation.
- `src/e2e/tests/keyboard.spec.ts` drives every canvas action by keyboard alone in two browser contexts.
- `@axe-core/playwright` joins `src/e2e` as a devDependency. The app bundle never loads it.

## Alternatives Considered

Pan keys:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keys on a focusable Canvas view region (chosen) | Keys act only where the user put focus. Arrow keys keep their meaning in fields and lists. | One more tab stop | Meets WCAG 2.1.1 with no clash |
| Global keys on the page | No extra tab stop | Arrow keys would pan while a user types or moves through a select | Breaks form and list keys |
| On-screen pan buttons | Visible and clickable | Four more buttons. A long pan takes many presses. | Adds clutter for a weaker result |

Sticky move:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Move mode in the DOM **Stickies** list (chosen) | Reuses the accessible list. A live region reports each step. | Move happens away from the drawn sticky | The list already serves as the accessible view of the map |
| Focusable Pixi objects | Focus sits on the drawn sticky | Pixi accessibility adds a DOM shadow per object, a cost at 2,000 stickies (ADR-0008) | Costs frame time and duplicates the list |
| Coordinate fields only | Exists today in the edit form | Typing numbers gives no sense of nearby stickies | Fails the north star aim of arranging the map by keyboard |

Cue beyond colour:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Outline shape per kind (chosen) | Shows at every zoom. One Graphics path per sticky, as today. | Shapes need a legend to learn | Meets WCAG 1.4.1 within the frame budget |
| A kind glyph per sticky | Reads without the legend | A glyph turns unreadable below 50% zoom, or adds one more object per sticky | Fails at low zoom or costs frame time |
| Always-on labels | Names each kind in words | Text at every zoom costs frame time at 2,000 stickies (ADR-0008). Labels below 50% turn unreadable. | Breaks the label limit of ADR-0008 |

axe-core binding:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `@axe-core/playwright` (chosen) | Maintained by the axe-core team. Tags and results map to Playwright directly. | One more development library | Smallest code for the checks |
| axe-core injected by hand | No Playwright binding | The spec must inject the script and parse results itself | Adds test code the binding already holds |
| pa11y | Runs from the command line | A second browser driver and its own config. No reuse of the signed-in Playwright context. | Duplicates the Playwright setup |

Licence:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Accept MPL-2.0 for a test-only dependency (chosen) | File-level copyleft. The repo changes no file of the library. | A licence outside the MIT and Apache set so far | No obligation arises while the repo leaves its files unchanged and never ships it |
| Refuse MPL-2.0 | Keeps the licence set narrow | Leaves axe-core injected by hand or pa11y | Costs more test code for no legal gain |

## Affected Components

| Component | Impact |
|-----------|--------|
| canvas-web | Adds the Canvas view region, the **Move** mode and live region, panel focus and Escape, and the kind outlines |
| e2e | Adds the axe-core and keyboard specs and the `@axe-core/playwright` devDependency |

## Consequences

**Positive:**
- A keyboard user pans, zooms, and arranges the map with no mouse.
- Each kind reads by shape at every zoom, so colour stops acting as the only cue.
- CI fails on a serious or critical axe-core violation or a lost keyboard path.

**Negative:**
- The Canvas view region adds one tab stop.
- Each nudge sends one Yjs update, as each drag end does.
- The e2e suite grows by two specs and takes longer.

**Risks:**
- The outline paths raised the CI frame time by about 13% on their own. The render group offsets it. P3 compares the result with the ADR-0009 baseline.
- A later axe-core release could add rules. The version stays pinned at 4.14.1.

## Related ADRs

- ADR-0002 - related-to
- ADR-0006 - extends
- ADR-0008 - related-to
- ADR-0009 - related-to

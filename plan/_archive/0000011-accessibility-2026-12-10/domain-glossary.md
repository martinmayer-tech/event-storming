---
title: "Domain Glossary - Accessibility"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.11.0"
---
# Domain Glossary - Accessibility

**Feature:** 0000011-accessibility
**Version:** 0.11.0

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Canvas view | The focusable region with the accessible name "Canvas view" that wraps the Pixi canvas. While it holds focus, the arrow keys pan and "+", "-", and "0" zoom. | view region | canvas-web, e2e |
| Move mode | The state of one sticky after a person presses its "Move" button. The button reads `aria-pressed="true"`, and the arrow keys nudge the sticky. Enter, Escape, or a blur ends it. | keyboard move | canvas-web, e2e |
| Nudge | One keyboard step of a sticky in move mode: 10 canvas pixels, or 50 with Shift. Each nudge writes `x` and `y` through `updateSticky`, as a drag does. | keyboard nudge | canvas-web, e2e |
| Outline shape | The polygon that marks a sticky kind beyond its colour: `rectangle`, `arrow`, `cut-top`, `rounded`, or `hexagon`. With the size and turn, it tells each kind apart. | outline, kind shape | canvas-web, e2e |
| Live region | The polite `aria-live` element that reads "{Kind} {text} at x {x}, y {y}" after each nudge. It never reads a note. | position announcement | canvas-web, e2e |
| Page state | One view of the app that `a11y.spec.ts` scans: the empty canvas, all 8 kinds, the edit form, each open panel, move mode, or a viewer's canvas | app state | e2e |
| Serious or critical issue | An axe-core violation of impact `serious` or `critical` under the tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, or `wcag22aa`. One such issue fails `a11y.spec.ts`. | blocking violation | e2e |
| Sticky kind | One of the eight EventStorming element types in `STICKY_KINDS`. Each kind now has its own outline and size pair. | kind | board-model, canvas-web |
| Stickies list | The DOM list named "Stickies" that stands in for the `aria-hidden` Pixi canvas. Each item holds "Kind: text" and the Move, Edit, and Delete buttons. | sticky list | canvas-web, e2e |

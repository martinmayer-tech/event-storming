---
title: "ADR 0184: Edit stickies in place"
summary: "People select a sticky on the board and type on it. An edit menu and a key hint float beside it, Tab and Enter add the next sticky, and each sticky casts a shared shadow."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0184 - Edit stickies in place

**Feature:** 0000168-edit-in-place
**Decided by:** the agent, from the design the human approved
**Date:** 2026-12-27T12:30:00Z

## Context

ADR-0183 made the board fill the window. A new sticky still opened its edit form in the **Stickies** panel, away from the sticky. The board had no selection, and stickies drew no shadow.

The design handoff, `Main.dc.html` and `Tokens.dc.html`, draws a selected sticky with a 3 px accent edge. An edit menu sits above it and a key hint below it. The handoff also asks for a drop shadow on every sticky. The board must still hold 60 frames per second with 2,000 stickies (ADR-0009), and must still draw only after a change (ADR-0183).

## Decision

### Selection

- A left press on a sticky selects it. The same press still starts a drag. A left press on empty board clears the selection.
- With the Canvas view focused and a sticky selected, Enter opens its text and Escape clears the selection.
- The page holds one selected sticky. The selection lives in the page and never enters the canvas document.
- A selected sticky that another client deletes leaves the selection, with any open text.
- A viewer has no selection. A press on a sticky pans, as before.

### Text on the sticky

- A double-click on a sticky, or Enter as above, opens its text on the sticky.
- A new sticky from the rail, a drop, a double-click, or the empty board opens straight into this state. Without a scene, as when WebGL fails, it opens the edit form in the **Stickies** panel as before.
- The field is a `textarea` laid over the sticky's text area. It scales with the view, uses the sticky's font and colour, and draws no box. The selected edge marks it. The scene hides the drawn text of that sticky meanwhile, so the words never show twice.
- The field takes the name "{kind} text", such as "Domain event text". The key hint describes it.
- The text writes through Yjs once, when the edit ends. Escape ends it and gives the Canvas view focus, with the sticky still selected. Focus that leaves the field ends it too, as does a press on empty board or on another sticky. One write per edit keeps the history panel to one entry, as the edit form did.
- The text stays one line, as in the add form and the edit form. A pasted line break becomes a space.

### Tab and Enter

- In the field, Tab adds the next sticky to the right, Shift+Tab to the left, and Enter below. Each new sticky has the same kind and opens its text.
- The design's hint reads "Tab next right, Shift+Tab left, Enter below, Esc done", so Enter takes "below". No key adds a line break, because the text is one line.
- The next sticky sits one grid step, 24 px, from the edge of the last one.
- The field keeps Tab, which is no keyboard trap: the hint under the sticky names Escape, and Escape always leaves.

### Edit menu and key hint

- The menu floats 12 px above the selected sticky, and the hint 22 px below it, as in the design. Both follow the sticky through a pan, a zoom, and a drag.
- The menu holds a **Change kind** select with the kind's swatch, **Duplicate**, and **Delete**. Its group takes the name "Edit menu for {kind}: {text}".
- **Change kind** offers the kinds of the phase plus the sticky's own kind, as the edit form does.
- **Duplicate** copies the text, kind, and note one grid step down and to the right, and selects the copy.
- **Delete** uses the same undo as the list, so **Undo delete** and Ctrl or Cmd+Z bring the sticky back (ADR-0056).
- The overlay follows the Canvas view in the page, so Tab from the region reaches the menu next.
- The overlay box passes presses to the board. Only the menu and the field take them.
- The overlay renders only while the page holds a selection. A pan of an idle board renders nothing in React.

### Sticky look

- Each sticky keeps its 1 px edge at 35% alpha. The selected sticky draws a 3 px `#2F5BD3` edge inside its own outline, so it keeps its size. The aggregate keeps its teal octagon.
- The resting shadow sits 5 px right and 6 px down, with an 8 px blur at 40% alpha of `rgb(20, 20, 20)`. The dragged sticky's shadow sits 10 px right and 12 px down, with a 12 px blur at 48% alpha.
- The scene paints every kind's resting and drag shadow once into one atlas on a page canvas. A canvas shadow blur matches the CSS blur. The board draws no filter and no blur per frame.
- The outline draws in place with its shadow, then a cut removes the outline. WebKit draws no shadow for a shape outside the canvas.
- All the shadows on show draw as one mesh of the atlas texture, in a layer under every sticky. A shadow then never falls on another sticky, which the design draws in one place.
- A change of visibility rebuilds the whole PixiJS render group, and its cost grows with the objects in it. A sprite per shadow raised the CI frame time by 19% to 45% against the base commit. A pan or a cull now rewrites the points of the one mesh, before the frame draws, and adds no object.
- Each shadow in the mesh is four bands around the part the sticky covers, where the cut left the atlas empty. A box sticky then fills about 70% fewer shadow pixels.
- Shadows draw for stickies inside the culled view only, in the same pass as the cull. An off-screen sticky adds no shadow point and no sprite. Under the canvas renderer a sticky gets its sprite the first time it shows. The atlas holds one image per kind and state, not one per sticky.
- The PixiJS canvas renderer draws no mesh. There each shadow is a sprite of its part of the atlas. With the mesh alone, CI's Firefox run lost its shadows and its pan.
- A drag rewrites the dragged sticky's points with the deeper shadow. The scene still draws only after a change.
- Below 50% zoom the shadows hide with the labels. There a shadow spans a pixel or two, and 2,000 shadows raised the CI frame time by 57%.
- The atlas uses a page canvas, because CI's WebKit drew no shadow from an `OffscreenCanvas`. Outside a page an `OffscreenCanvas` stands in. A browser with neither draws the stickies with no shadow.

## Alternatives considered

- **A PixiJS blur filter per sticky.** Rejected. The handoff forbids it, and a filter per sticky renders each one to its own target every frame.
- **A sprite of a shared texture per shadow.** Rejected. Each sprite entered and left the render group on a cull, and CI measured the cost above the 10% budget.
- **Write the text on each key.** Rejected. Every key would add a history entry and a sync update. Others see the text once the edit ends, as with the edit form.
- **Shift+Enter for below, and Enter for a line break.** Rejected. The text is one line across the app, and the design's hint gives Enter to "below".
- **A Technology note button in the menu, as the design draws.** Deferred. The note keeps its field in the edit form of the **Stickies** panel, and the scope asked for kind, duplicate, and delete.
- **A drawn hint and menu in PixiJS.** Rejected. HTML controls give screen readers and the keyboard their native roles.

## Consequences

- A rail press, a drop, or a double-click no longer opens the **Stickies** panel. Specs that wrote a new sticky through the edit form now type on the board and press Escape.
- The scene draws one more mesh, under every sticky, from 50% zoom up. The CI performance gate (ADR-0027) compares the frame time with the base commit.
- A double-click on a sticky opens its text, where before it did nothing.
- The WebKit build in CI shows no shadow pixel, with a sprite, a mesh, an `OffscreenCanvas`, or a page canvas. The spec checks the shadow in Chromium and Firefox only. Nobody has found the cause yet.
- A sync moves a sticky node only when its draw place changed, so a keystroke no longer walks every node.
- `labelArea` and `boundingBox` moved to `stickyStyles.ts`, so the overlay and the shadow share them with the scene.

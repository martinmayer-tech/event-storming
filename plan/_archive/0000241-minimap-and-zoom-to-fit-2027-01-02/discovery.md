---
title: "Discovery - 0000241-minimap-and-zoom-to-fit"
summary: "Raw discovery-pass findings for bundle 4 of the twenty-second goal: a minimap and zoom to fit, mind maps with auto-layout, search across the board, and tags on items."
---
# Discovery - 0000241-minimap-and-zoom-to-fit

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000241-minimap-and-zoom-to-fit, cut from origin/main at 039e5314, with the bundle 3 records commit 6ae43658` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.67.0`. Next minor `0.68.0`. The live server runs 0.64.0 and updates with `deploy/server/update.sh`.
- Last archive: `plan/_archive/0000237-connector-styles-2027-01-02`.
- Backlog: 0000267 (phone board room) stays for bundle 10 (0000265). 0000268 (one selection for stickies and items) stays open. Zoom to fit a selection works on either selection as it stands.
- Repo instructions (`ravintio-overrides/instructions/`): none.
- Bundle rows: 0000241 (minimap and zoom to fit), 0000242 (mind maps with auto-layout), 0000243 (search across the board), 0000244 (tags on items). ADR-0237 sets the split.
- The zoom control has a Fit button, "Fit all stickies" (ADR-0183). `fit()` in `StickyScene.tsx` takes the box of the stickies only. Items, frames, and connectors stay out. No key fits the view, and nothing fits a selection.
- `fitRect` and `revealRect` in `viewport.ts` already keep the chrome clear with `FIT_INSETS`.
- No minimap exists. `onViewChange` fires after each finished view change. `visibleArea()` gives the canvas rectangle on screen.
- Items (ADR-0240) hold four types in one root with a field table per type (`ITEM_FIELD_RULES`). A new type or field lands in that table, the REST parsers, the MCP schemas, the item layer, and the board image.
- Stickies keep their own root and field set (`STICKY_FIELDS` in `schema.ts`). The update check refuses any other field.
- Nothing searches the board. The page has the Stickies list only. Comments do not exist yet (bundle 6).
- No item or sticky holds tags.
- The layout actions (ADR-0246) and the router (ADR-0244) live in board-model and are pure. A tree layout can sit beside them.
- The board image (`boardSvg.ts`) draws every item type. Area `stickies` takes sticky ids only.
- The phone rail scrolls sideways in one row below 640 pixels, so a new draw tool adds width and no height.
- CI runs unit tests, Playwright on Chromium, Firefox, and WebKit, and a performance gate against the base commit.
- Main CI on 039e5314 sat in the queue at discovery.
- Constraining ADRs: ADR-0183, ADR-0186, ADR-0189, ADR-0190, ADR-0203, ADR-0236, ADR-0237, ADR-0240, ADR-0241, ADR-0242, ADR-0243, ADR-0244, ADR-0245, ADR-0246.

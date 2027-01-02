---
title: "Discovery - 0000237-connector-styles"
summary: "Raw discovery-pass findings for bundle 3 of the twenty-second goal: connector styles and labels, routing around items, snapping and guides, and align, distribute, and tidy."
---
# Discovery - 0000237-connector-styles

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000237-connector-styles, cut from origin/main at e59a0f02, with the bundle 2 records commit e33d067b` |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.66.0`. Next minor `0.67.0`. The live server runs 0.64.0.
- Last archive: `plan/_archive/0000233-board-items-model-2027-01-02`. Backlog: 0000267 (phone board room), left for bundle 10 (0000265).
- Repo instructions (`ravintio-overrides/instructions/`): none.
- Bundle rows: 0000237 (connector styles and labels), 0000238 (routing around items), 0000239 (snapping and guides), 0000240 (align, distribute, and tidy). ADR-0237 sets the split.
- Connectors live in the `connectors` root of ADR-0190 with `from`, `to`, and `createdAt`, plus the batch marks. Both ends must be stickies (`addConnector` in `boardObjects.ts`). The update check refuses any other field (`checkObjectValue` in `schema.ts`).
- `connectorPath` in `board-model/src/image/boardLook.ts` draws a straight line from edge to edge with one head. The page (`boardLayers.ts`) and the board image (`boardSvg.ts`) share it.
- The page makes a connector only from the selection bar, for exactly two selected stickies.
- Items (ADR-0240) share the UUID space with stickies. The item layer (`itemLayer.ts`) and the item tools (`itemTools.ts`) run apart from the sticky scene, with their own selection and hit test (ADR-0242).
- Sticky drags run through `dragHandler.ts`, item drags through the item controller. Neither snaps. The board draws a 24 pixel dot grid.
- `arrange.ts` tidies a whole EventStorming board (ADR-0197). No action aligns or spreads a selection.
- Connector readers: the canvas file, snapshots, report, format guide, arrange, the board summary, and the board image.
- CI runs unit tests, Playwright on Chromium, Firefox, and WebKit, and a performance gate against the base commit.
- Main CI run 53271328034 on e59a0f02 was in progress at discovery.
- Constraining ADRs: ADR-0186, ADR-0189, ADR-0190, ADR-0197, ADR-0203, ADR-0236, ADR-0237, ADR-0240, ADR-0241, ADR-0242.

# Execution Plan - Accessibility

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000011-accessibility
**Version:** 0.11.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-keyboard-view.md](requirements/req-001-keyboard-view.md) | A focusable "Canvas view" region pans with the arrow keys and zooms with "+", "=", "-", and "0" |
| [req-002-keyboard-move.md](requirements/req-002-keyboard-move.md) | A **Move** button per sticky nudges it with the arrow keys, and a polite live region reads its position |
| [req-003-panel-focus.md](requirements/req-003-panel-focus.md) | Share, History, and Pain points take focus on open, and Escape closes them and the edit form |
| [req-004-kind-shapes.md](requirements/req-004-kind-shapes.md) | One outline shape per kind in the scene and the legend, within the frame-time budget |
| [req-005-automated-checks.md](requirements/req-005-automated-checks.md) | `a11y.spec.ts` runs axe-core over each page state, and `keyboard.spec.ts` drives every canvas action by keyboard |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Accessibility | axe-core issues on each app page state | 0 violations of impact `serious` or `critical` for tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa` | REQ-005 AC-1, `a11y.spec.ts` over 8 page states |
| NFR-002 | Accessibility | Keyboard reach of every canvas action | 15 actions done with keys only, 0 `click(`, `fill(`, or `page.mouse` calls after sign-in | REQ-005 AC-2, `keyboard.spec.ts` |
| NFR-003 | Performance | A keyboard nudge reaches another browser on a local run | p95 below 200 ms over 50 nudges | REQ-002 AC-3 in `keyboard.spec.ts` |
| NFR-004 | Performance | CI frame time with the outlines at 2,000 stickies and 25% zoom | within 10% of `frameTimeMs` 0.8979 in `src/e2e/perf/baseline/ci-baseline.json` | REQ-004 AC-3, `pnpm perf:ci` in the CI perf job |
| NFR-005 | Security | Viewer writes by keyboard | 0. A viewer gets 0 **Move** buttons. | REQ-002 AC-3 and `keyboard-move.test.tsx` |
| NFR-006 | Privacy | Technology notes in the live region | 0. The region reads kind, text, and position only. | REQ-002 AC-1 |
| NFR-007 | Compatibility | Distinct cue per kind | 8 distinct triples of outline, width, and height | REQ-004 AC-1, `sticky-styles.test.ts` |
| NFR-008 | Licence | `@axe-core/playwright` (MPL-2.0) reach | devDependency of `src/e2e` only. 0 imports from `src/canvas-web`. | U4 grep of `src/canvas-web` and the Vite build |

## API Summary

No REST, event stream, or MCP change. The run adds no route to `src/sync-server/docs/openapi.yaml`.

Browser interface changes in canvas-web:

| Interface | Change | Feature |
|-----------|--------|---------|
| `SceneControls` in `StickyScene.tsx` | gains `panBy(dx, dy)` | 0000011-accessibility |
| `StickyStyle` in `stickyStyles.ts` | gains `outline`: `rectangle`, `arrow`, `cut-top`, `rounded`, or `hexagon` | 0000011-accessibility |
| `outlinePoints(style)` in `stickyStyles.ts` | new pure function, the polygon of an outline in sticky pixels | 0000011-accessibility |

## Data Model Summary

No schema or SQL change. A keyboard nudge writes `x` and `y` through `updateSticky`, as a drag does.

| Entity | Owner Component | Key Fields | Relationships |
|--------|----------------|------------|--------------|
| Sticky `Y.Map` in the `stickies` root | sync-server stores it. board-model functions write it. | `x`, `y`, unchanged in shape | A nudge writes one update per key press |

## Component Interactions

```mermaid
flowchart LR
  Keys[Keyboard] -- "arrows, + - = 0" --> Region[Canvas view region]
  Region -- "SceneControls.panBy, zoomBy, reset" --> Scene[StickyScene]
  Keys -- "Move mode arrows" --> List[Stickies list]
  List -- "updateSticky x, y" --> Doc[(Yjs canvas document)]
  Doc -- "Yjs protocol" --> Hocus[Hocuspocus]
  Styles[STICKY_STYLES + outlinePoints] -.-> Scene
  Styles -.-> Legend[KindLegend SVG swatch]
  E2E[e2e: a11y.spec, keyboard.spec] -- "AxeBuilder, keyboard only" --> Region
```

## Test impact

<!-- rule: piv-template-test-impact-table -->
| Cause | Test | Unit |
|-------|------|------|
| Public interface change: `SceneControls` gains `panBy` | `src/canvas-web/test/zoom-controls.test.tsx:12-35` hands the page a `SceneControls` literal with `zoomBy` and `reset` only. `tsc` fails until the fake gains `panBy`. | U1 |
| Public interface change: `SceneControls` gains `panBy` | `src/canvas-web/test/pain-points-panel.test.tsx:24-28` hoists fake controls with `zoomBy`, `reset`, and `centreOnSticky`, typed as `SceneNavigation` at `:35`. The fake gains `panBy: vi.fn()`. | U2 |
| Public interface change: `panBy` in `viewport.ts` | `src/canvas-web/test/viewport.test.ts` covers `panBy` already, and stays green. U1 adds the 50 and 200 pixel steps from REQ-001. | U1 |
| Schema change: `STICKY_STYLES` gains `outline` | `src/canvas-web/test/sticky-styles.test.ts:43-53` compares each entry with `toEqual` on name, fill, size, and rotation. It fails until its table gains the outline column. | U3 |
| Schema change: `STICKY_STYLES` sizes | `src/canvas-web/test/technology-note.test.tsx:144-167` reads `width`, `height`, and `rotation` for the note marker box. Sizes stay, so it stays green. U1 adds a check that the marker sits inside `outlinePoints` for `cut-top`, `arrow`, and `hexagon`. | U1 |
| Output change: the legend swatch turns from a styled `span` into an SVG (R-010) | `src/canvas-web/test/palette-legend.test.tsx:80-88` reads each legend item's `textContent`. U3 updates it and adds REQ-004 AC-2 swatch checks. | U3 |
| Output change: legend markup | `src/canvas-web/test/phase-select.test.tsx:77-81` reads legend `textContent`. The swatch holds no text, so it stays green. | none |
| Output change: legend CSS | `.legend-swatch` in `src/canvas-web/src/styles.css:115-118` draws a box outline round the swatch. U3 drops it for the SVG stroke. No test reads it. | U3 |
| Output change: the **Stickies** list gains a **Move** button per sticky | `src/canvas-web/test/canvas-page.test.tsx:171-172` and `src/e2e/tests/access.spec.ts:114` match `/^Edit /` and `/^Delete /`, and stay green. `edit-move-delete.test.tsx` names exact Edit and Delete buttons, and stays green. | none |
| Output change: button counts in the list or toolbar | none found. No test counts all buttons. `canvas-page.test.tsx:143-156` names the three zoom buttons, and the keys add no button. | none |
| Output change: a polite live region | `src/canvas-web/test/canvas-page.test.tsx:122`, `:128`, `:154`, `:209`, `:222`, `:228` and `src/e2e/tests/access.spec.ts:52-81` expect one `status` role. The live region carries `aria-live="polite"` and no `status` role, so all stay green. | none |
| Output change: a "Canvas view" region wraps the canvas | `src/e2e/tests/pan-zoom.spec.ts:27`, `phases-notes.spec.ts:194`, and `shared-changes.spec.ts:255` locate `.sticky-scene canvas`. The inner container keeps the class `sticky-scene`, so all stay green. | none |
| Output change: a new region role | `getByRole("region", { name })` in `access.spec.ts:25`, `agents.spec.ts:35`, `offline.spec.ts:103`, `presence-history.spec.ts:26`, and `history-panel.test.tsx:213` name "Sharing", "History", or "Agents". None matches "Canvas view". | none |
| Output change: panel headings "Sharing" and "Pain points" | The Share section keeps the name "Sharing", so its region locators stay green. `pain-points-panel.test.tsx:63` and `phases-notes.spec.ts:203` find the toggle by button role, and a heading does not match. "Pain points panel" appears in no test. | none |
| Output change: focus moves off the toggle on panel open | none found. No test in `src/canvas-web/test` or `src/e2e/tests` expects focus on a panel toggle after open. `share-panel.test.tsx`, `history-panel.test.tsx`, and `edit-move-delete.test.tsx` gain REQ-003 cases. | U2 |
| Output change: Escape closes panels and the edit form | none found for `Escape` in the test folders | U2 |
| Output change: StickyScene drawing calls | none found. Nine canvas-web test files mock `StickyScene`, and none reads `Graphics` calls. `technology-note.test.tsx:24-31` keeps the real `noteMarkerRect`. | U1 |
| Output change: frame time | `src/e2e/perf/baseline/ci-baseline.json` holds `frameTimeMs` 0.8979. `src/e2e/perf/ci.perf.ts` and `gate.ts` compare with it. No unit edits the baseline. P3 runs `pnpm perf:ci`. | none |
| Output change: version 0.11.0 | `src/agent-mcp/test/bin.test.ts:75` expects 0.10.0. P4 ship moves it with the version fields. | P4 ship |
| Output change: `docs/`, `README.md` | none found in the test folders. `docs-check.mjs` reads each `docs/manifest/*.yml`. | U5 |
| Dependency change: `@axe-core/playwright` in `src/e2e/package.json` and `pnpm-lock.yaml` | none found in the test folders | U4 |
| Path move | none. The run moves no file. | none |
| Workflow job or step edit | none. `ci.yml` runs `pnpm test:e2e` at line 67, which picks up both new specs. | none |
| New test file: canvas-web Vitest files | `src/canvas-web/vite.config.ts:9` includes `test/**/*.test.tsx` and `test/**/*.test.ts`. | U1, U2 |
| New test file: `src/e2e/tests/a11y.spec.ts` and `keyboard.spec.ts` | `src/e2e/playwright.config.ts` sets `testDir: "tests"`. | U4 |
| Diff reader | none. No unit reads a git diff. | none |
| Hook change | none. No unit changes a hook. | none |

## Branch-point reads

Read from `origin/main` at `de83ad8`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/src/StickyScene.tsx` | de83ad8 | U1 |
| `src/canvas-web/src/CanvasPage.tsx` | de83ad8 | U1 |
| `src/canvas-web/test/canvas-view-keys.test.tsx` | new | U1 |
| `src/canvas-web/test/keyboard-move.test.tsx` | new | U1 |
| `src/canvas-web/test/viewport.test.ts` | de83ad8 | U1 |
| `src/canvas-web/test/zoom-controls.test.tsx` | d6e1264 | U1 |
| `src/canvas-web/test/technology-note.test.tsx` | de83ad8 | U1 |
| `src/canvas-web/src/SharePanel.tsx` | b395882 | U2 |
| `src/canvas-web/src/HistoryPanel.tsx` | 723a004 | U2 |
| `src/canvas-web/src/PainPointsPanel.tsx` | de83ad8 | U2 |
| `src/canvas-web/src/StickyEditForm.tsx` | de83ad8 | U2 |
| `src/canvas-web/src/usePanelFocus.ts` | new | U2 |
| `src/canvas-web/test/panel-focus.test.tsx` | new | U2 |
| `src/canvas-web/test/share-panel.test.tsx` | b395882 | U2 |
| `src/canvas-web/test/history-panel.test.tsx` | 723a004 | U2 |
| `src/canvas-web/test/pain-points-panel.test.tsx` | de83ad8 | U2 |
| `src/canvas-web/test/edit-move-delete.test.tsx` | de83ad8 | U2 |
| `src/canvas-web/src/stickyStyles.ts` | 6e68cdc | U3 |
| `src/canvas-web/src/KindLegend.tsx` | de83ad8 | U3 |
| `src/canvas-web/src/styles.css` | de83ad8 | U3 |
| `src/canvas-web/test/sticky-styles.test.ts` | 6e68cdc | U3 |
| `src/canvas-web/test/palette-legend.test.tsx` | de83ad8 | U3 |
| `src/e2e/tests/a11y.spec.ts` | new | U4 |
| `src/e2e/tests/keyboard.spec.ts` | new | U4 |
| `src/e2e/package.json` | 1fc9f0f | U4 |
| `pnpm-lock.yaml` | 1fc9f0f | U4 |
| `README.md` | de83ad8 | U5 |
| `docs/architecture-overview.md` | de83ad8 | U5 |
| `docs/manifest/architecture-overview.md.yml` | de83ad8 | U5 |
| `docs/component-registry.md` | de83ad8 | U5 |
| `docs/dependency-graph.md` | de83ad8 | U5 |
| `docs/decisions-index.md` | de83ad8 | U5 |
| `src/canvas-web/component.yml` | de83ad8 | U5 |
| `src/canvas-web/docs/interface-contract.md` | de83ad8 | U5 |
| `src/canvas-web/docs/test-coverage.md` | de83ad8 | U5 |
| `src/e2e/component.yml` | de83ad8 | U5 |
| `src/e2e/docs/test-coverage.md` | de83ad8 | U5 |

`docs/adr/0025-keyboard-access-and-kind-shapes.md` exists on this branch only, from P1. No unit edits it.

## Units

Each test goes RED before its code goes GREEN. A test that pins behaviour the code already has proves its oracle first. A planted fault must turn it red.

### U1 - Keyboard view, keyboard move, and outline drawing (canvas-web, REQ-001, REQ-002, REQ-004 scene side)

U1 owns `StickyScene.tsx`, so it also draws the outlines that U3 defines.

- RED: `canvas-view-keys.test.tsx` checks REQ-001 AC-1 to AC-3.
  - Tab reaches a region named "Canvas view". The canvas element keeps `aria-hidden`.
  - ArrowRight then Shift+ArrowDown give views (-50, 0) and (-50, -200). Window scroll stays put.
  - "+", "=", "-", "0" read "125%", "156%", "125%", "100%". Keys with focus elsewhere change nothing.
- RED: `viewport.test.ts` adds the 50 and 200 pixel steps through `panBy`.
- GREEN: `StickyScene.tsx` wraps the Pixi container in a `div` with `role="region"`, `tabIndex={0}`, and `aria-label="Canvas view"`.
  - The inner container keeps the class `sticky-scene` and `aria-hidden`.
  - A `keydown` handler on the region maps the keys and calls `preventDefault` on each one it handles.
  - `SceneControls` gains `panBy(dx, dy)`. `zoom-controls.test.tsx` adds `panBy` to its fake.
- RED: `keyboard-move.test.tsx` checks REQ-002 AC-1 and AC-2, the blur rule, and 0 **Move** buttons for a viewer.
  - The live region reads "Command Place order at x 50, y 90" and holds no "Runs on Kafka".
- GREEN: `CanvasPage.tsx` adds a **Move** button before **Edit**, named "Move {Kind}: {text}", with `aria-pressed`.
  - One sticky at most holds move mode. Arrows nudge by 10, or 50 with Shift, through `updateSticky`.
  - Enter, Escape, or a blur ends move mode. Focus stays on the button.
  - A `div` with `aria-live="polite"` and the class `visually-hidden` holds the message. It takes no `status` role.
- RED: `technology-note.test.tsx` adds a check that the note marker sits inside `outlinePoints` for each kind.
- GREEN: `applyStyle` in `StickyScene.tsx` draws `outlinePoints(style)` as one `poly` path, in place of `rect`. `noteMarkerRect` keeps the marker inside the outline.
- U1 writes no CSS. The region uses the global `:focus-visible` rule and the existing `.visually-hidden` class in `styles.css`.

### U2 - Panel focus and Escape (canvas-web, REQ-003)

- RED: `panel-focus.test.tsx` checks REQ-003 AC-1 to AC-3.
  - Enter on "Share", "History", and "Pain points" lands focus on the headings "Sharing", "History", and "Pain points".
  - Escape inside each panel removes it, sets `aria-expanded` false, and focuses its toggle.
  - Escape in the edit form text field closes it with no write, and focuses "Edit Domain event: Order placed".
- GREEN: `usePanelFocus.ts` gives a heading ref and an Escape handler. It focuses the heading after open and the toggle after Escape.
- GREEN: `SharePanel.tsx` adds the `h2` "Sharing" with `tabIndex={-1}`. The section keeps the name "Sharing".
- GREEN: `PainPointsPanel.tsx` adds the `h2` "Pain points" with `tabIndex={-1}`, which labels the section.
- GREEN: `HistoryPanel.tsx` gives its `h2` "History" `tabIndex={-1}`.
- GREEN: `StickyEditForm.tsx` calls `onCancel` on Escape. `CanvasPage` already returns focus to **Edit** on Cancel.
- `share-panel.test.tsx`, `history-panel.test.tsx`, `pain-points-panel.test.tsx`, and `edit-move-delete.test.tsx` gain one REQ-003 case each.
- `pain-points-panel.test.tsx` adds `panBy: vi.fn()` to its fake controls, so `tsc` passes once U1 lands.

### U3 - Kind outlines and legend (canvas-web, REQ-004)

- RED: `sticky-styles.test.ts` checks REQ-004 AC-1.
  - Its table gains the outline column. The 8 triples of outline, width, and height hold 8 distinct values.
  - It checks `outlinePoints` for each outline against fixed polygons, and the 45 degree hotspot turn.
- GREEN: `stickyStyles.ts` adds `outline` to `StickyStyle` and each entry. It exports `outlinePoints(style)`, a pure function.
  - `arrow` points the right edge. `cut-top` cuts both top corners. `rounded` gives the policy corners. `hexagon` points both side edges.
- RED: `palette-legend.test.tsx` checks REQ-004 AC-2. Each legend item holds one SVG swatch whose points match `outlinePoints` at one tenth size, and its name as text.
- GREEN: `KindLegend.tsx` draws an `svg` swatch with `aria-hidden`, filled with the kind colour and stroked dark. It holds no text.
- GREEN: `styles.css` drops the box outline of `.legend-swatch`, so the SVG stroke alone draws the shape.
- U3 leaves `StickyScene.tsx` to U1.

### U4 - axe-core and keyboard specs (e2e, REQ-005, REQ-002 AC-3)

- `src/e2e/package.json` adds `@axe-core/playwright` 4.14.1 to `devDependencies`. `pnpm install` updates `pnpm-lock.yaml`.
- `a11y.spec.ts` runs `AxeBuilder` with the five WCAG tags over 8 states.
  - The states: empty canvas, all 8 kinds at Software Design, edit form open, each of 3 panels open, move mode on, and a viewer's canvas.
  - It fails on any `serious` or `critical` violation and names each rule id. It never scans the Keycloak page.
- `keyboard.spec.ts` signs in an owner and an invited viewer in two browser contexts on one canvas.
  - The owner performs the 15 actions of REQ-005 with Tab, Shift+Tab, Enter, Space, arrows, and Escape only. It tabs to **Import JSON**.
  - The viewer's browser shows the owner's sticky changes, and its list holds 0 **Move** buttons.
  - 50 nudges reach the viewer with p95 below 200 ms. The spec times each press against the position the viewer reads.
  - A source check in the spec finds no `click(`, `fill(`, or `page.mouse` after sign-in.
- U4 runs each spec RED against `main` behaviour first. Both fail before U1 to U3 land.
- A serious or critical violation in a canvas-web file goes to the lead after batch 3. The lead fixes it and logs the deviation in the build log.

### U5 - Living docs

- `README.md` describes the keyboard keys, the **Move** mode, and the kind shapes.
- `docs/architecture-overview.md` gains an "Accessibility" section. `docs/manifest/architecture-overview.md.yml` lists it.
- `docs/component-registry.md` and `docs/dependency-graph.md` add `@axe-core/playwright` to e2e.
- `docs/decisions-index.md` lists ADR-0025 as proposed.
- `src/canvas-web/component.yml`, its `docs/interface-contract.md`, and its `docs/test-coverage.md` describe `panBy`, `outline`, `outlinePoints`, and the new tests.
- `src/e2e/component.yml` and `src/e2e/docs/test-coverage.md` list both specs and the devDependency.
- Version fields stay for P4 ship.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U2 | none | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/src/PainPointsPanel.tsx`, `src/canvas-web/src/StickyEditForm.tsx`, `src/canvas-web/src/usePanelFocus.ts`, `src/canvas-web/test/panel-focus.test.tsx`, `src/canvas-web/test/share-panel.test.tsx`, `src/canvas-web/test/history-panel.test.tsx`, `src/canvas-web/test/pain-points-panel.test.tsx`, `src/canvas-web/test/edit-move-delete.test.tsx` | 1 | none | none |
| U3 | none | `src/canvas-web/src/stickyStyles.ts`, `src/canvas-web/src/KindLegend.tsx`, `src/canvas-web/src/styles.css`, `src/canvas-web/test/sticky-styles.test.ts`, `src/canvas-web/test/palette-legend.test.tsx` | 1 | none | none |
| U1 | U3 | `src/canvas-web/src/StickyScene.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/canvas-view-keys.test.tsx`, `src/canvas-web/test/keyboard-move.test.tsx`, `src/canvas-web/test/viewport.test.ts`, `src/canvas-web/test/zoom-controls.test.tsx`, `src/canvas-web/test/technology-note.test.tsx` | 2 | `StickyScene.tsx` draws `outlinePoints` and the `outline` field that U3 adds. No other unit is free to run beside it. | none |
| U4 | U1, U2, U3 | `src/e2e/tests/a11y.spec.ts`, `src/e2e/tests/keyboard.spec.ts`, `src/e2e/package.json`, `pnpm-lock.yaml` | 3 | none | port:1234, port:5173, port:8080, lock:pnpm-lock.yaml |
| U5 | U1, U2, U3 | `README.md`, `docs/architecture-overview.md`, `docs/manifest/architecture-overview.md.yml`, `docs/component-registry.md`, `docs/dependency-graph.md`, `docs/decisions-index.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/interface-contract.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/component.yml`, `src/e2e/docs/test-coverage.md` (living docs unit) | 3 | none | none |

- No file appears in two units.
- `StickyScene.tsx` holds the region, the keys, `panBy`, and the outline drawing. U1 owns it, so U1 waits for the U3 style table.
- `CanvasPage.tsx` changes only for the **Move** mode and the live region. U2 needs no change there, as each panel owns its toggle and Cancel already returns focus.
- `styles.css` changes only for the legend swatch. U1 needs no CSS.
- `pnpm-lock.yaml`: only U4 changes it. The npm registry answers through the proxy.
- Packages export their TypeScript sources, so no unit shares build output.
- Ports: canvas-web Vitest binds no port. Only U4 binds ports 1234, 5173, and 8080.
- The test database: no unit adds a database suite. The full suite runs at each batch end.
- P3 runs `pnpm perf:ci` against the stored baseline for NFR-004.

## Assumptions

Each is a risk item with likelihood: medium.

| ID | Assumption | Impact if Wrong |
|----|-----------|----------------|
| A-001 | Arrow keys on the focused Canvas view clash with no browser key | A later row moves pan to other keys |
| A-002 | An outline shape counts as a cue beyond colour under WCAG 1.4.1 | A later row adds a glyph per kind |
| A-003 | The existing pages hold no serious or critical axe-core violation outside the files U1 to U3 touch | The lead fixes each one after batch 3 and logs the deviation |

## Open Questions

| ID | Question | Blocking |
|----|----------|----------|
| none | none | none |

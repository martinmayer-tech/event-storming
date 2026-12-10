---
title: "Discovery - 0000011-accessibility"
summary: "Raw findings before the self-check for keyboard coverage of every canvas action, axe-core checks, and non-colour kind cues."
---
# Discovery - 0000011-accessibility

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000010, 0000014, and 0000016 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `de83ad8` after PR #12 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.10.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- The north star asks for three things:
  - axe-core checks in Playwright report zero serious or critical WCAG 2.2 AA issues.
  - Playwright keyboard tests cover every canvas action.
  - Colour is never the only cue for a sticky type.
- This is the last `planned` row on the roadmap.

#### Keyboard reach today

| Action | Keyboard today | Source |
|--------|----------------|--------|
| Add a sticky and choose its kind | yes | `src/canvas-web/src/CanvasPage.tsx:206-224` |
| Edit text, kind, and note | yes. Focus moves into the form. No Escape key. | `CanvasPage.tsx:271`, `StickyEditForm.tsx:71` |
| Move a sticky | only by typing X and Y in the edit form | `StickyEditForm.tsx:85-98` |
| Delete a sticky | yes. Focus moves to the next sticky. | `CanvasPage.tsx:144` |
| Pan | no. Drag and wheel only. | `StickyScene.tsx:359-403` |
| Zoom in, out, and reset | buttons only, no shortcut keys | `ZoomControls.tsx` |
| Set the phase | yes | `PhaseSelect.tsx` |
| Pain points, go to a hotspot | yes. Focus stays on the toggle. | `PainPointsPanel.tsx` |
| History | yes | `HistoryPanel.tsx` |
| Share, roles, agent tokens | yes. Focus stays on the toggle. | `SharePanel.tsx` |
| Export and import JSON | yes | `CanvasJsonControls.tsx` |
| Sign out | yes | `UserMenu.tsx` |

- No e2e spec drives any action by keyboard. Every spec uses `click`, `fill`, or the mouse.
- The Pixi canvas is `aria-hidden` (`StickyScene.tsx:544`). The DOM list `Stickies` stands in for it, with "Kind: text" plus **Edit** and **Delete** per sticky.
- No panel handles the Escape key. Opening Share or Pain points leaves focus on the toggle.
- A global `:focus-visible` outline of 3 px exists (`styles.css:64`).

#### Colour cue

- The legend and the DOM list show each kind as text.
- The canvas draws a kind label, but hides every label below 50% zoom (`sceneCulling.ts:7`).
- Size and turn tell only actor, aggregate, and hotspot apart (`stickyStyles.ts`). Domain event, command, and read model share 160 by 100. Policy and external system share 220 by 100.
- Below 50% zoom, colour alone tells those five kinds apart.

#### axe baseline

- A scratch scan with `@axe-core/playwright` 4.14.1 (MPL-2.0) ran tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, and `wcag22aa`.
- The app pages gave 0 violations in every state: empty canvas, four kinds, edit form, phase change, and each panel open.
- The Keycloak sign-in page gave 2 issues: `aria-valid-attr-value` (critical) and `color-contrast` (serious). That page belongs to the identity provider, not this app.
- No package in the repo depends on axe-core today.

#### Other

- Constraining ADRs:
  - ADR-0002: PixiJS draws the canvas.
  - ADR-0006: the sticky colour and size table.
  - ADR-0008: the local viewport, and label culling below 50% zoom for the frame-time budget.
  - ADR-0009: the performance suites and the frame-time baseline.
- Backlog: 0000015, 0000018, and 0000019 stay open. None serves this row.
- Repo instructions: none.
- Baseline suite: running in a clean clone on `abe69fd`.

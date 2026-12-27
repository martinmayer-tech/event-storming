---
title: "UI design handoff"
summary: "The approved app UI design: decisions, tokens, screens, and quality bars. The prototype artboards sit in plan/design/prototype."
status: "active"
---
# UI design handoff

The human approved this design in Claude Design, and the app UI follows it. The design lives in two places:

- The original brief: `docs/design/claude-design-brief.md`.
- The prototype artboards: `plan/design/prototype/*.dc.html`. These are HTML with inline styles and a small JS logic block. Read them as the visual spec. Do not copy their markup format. Build in the app's React and PixiJS code.

| Artboard file | Screen |
|---|---|
| `Main.dc.html` | The board: canvas fills the window, floating top bar, tool rail, panel dock, zoom control, side panels, user menu, sticky edit menu, presence cursors |
| `EmptyBoard.dc.html` | The empty board state |
| `Share.dc.html` | The share dialog, with AI agent tokens |
| `Canvases.dc.html` | The canvas list home page |
| `SignIn.dc.html` | The sign-in page (a Keycloak login theme) |
| `Account.dc.html` | Your account |
| `Team.dc.html` | The team page, with the add, remove, and ask-support dialogs |
| `Tokens.dc.html` | Design tokens and component states |

Where the brief and the artboards differ, the artboards and the decisions below win. The brief predates the team rules (ADR-0174 to ADR-0176). The code's current behaviour wins over both for what a feature does. The design changes only how it looks and flows.

## Decisions the human made

- Sticky kind colours stay as today, except Aggregate, which is teal `#2ec4b6`. Text on every sticky is `#1a1a1a`.
- Aggregate's outline is an octagon: its rectangle with only the very corners cut off at 45 degrees (about 15 to 18% of the short side).
- Every sticky shape, and every kind icon in the tool rail and legend, has the same thin outline: `#1a1a1a` at 35% alpha, 1 px. The app already strokes stickies with this.
- Stickies have a drop shadow down and to the right: resting offset 5 px right and 6 px down, blur 8 px, `rgba(20,20,20,.40)`. While dragged: 10 px right, 12 px down, blur 12 px, alpha .48. The board must still hold 60 frames per second with 2,000 stickies (the existing frame-time baseline, ADR-0009). In PixiJS, do not add a blur filter per sticky. Use one pre-rendered shadow texture per kind and size, drawn as a sprite under each visible sticky, or a cheaper method that measures within budget. If no method holds the budget, ship without shadows and say so plainly.
- Right-drag and middle-drag pan the board anywhere, including over stickies.
- The selected sticky shows a 3 px `#2F5BD3` outline in its own shape.

## Tokens (light theme)

| Token | Value | Use |
|---|---|---|
| ground | `#FAFAF8` | Page background |
| board | `#F5F5F2` with a 24 px dot grid of `#D3D2CB` 1 px dots | Board |
| surface | `#FFFFFF` | Bars, panels, dialogs |
| surface-sunken | `#F1F1EE` | Segmented controls, close buttons |
| border | `#E2E2DD` | Outlines and dividers |
| border-strong | `#C9C9C2` | Inputs, secondary buttons |
| divider | `#ECECE8` | Inner dividers |
| text | `#1F2328` | Body text |
| text-muted | `#5B616B` | Helper text |
| accent | `#2F5BD3`, hover `#1E3F9E`, tint `#E8EEFB` | Primary actions, focus ring, active toggles |
| success | `#1F7A4D` | Saved, active |
| warning | `#8A4B00` text, `#C77700` mark, `#FFF6E5` fill, `#F0D29A` edge | Offline, pending |
| danger | `#B42318`, fill `#FDECEA`, edge `#F3B8B1` | Remove, errors |

Dark values are in `Tokens.dc.html`. A dark theme is optional. Ship light only unless it costs little.

- Type: Inter sets body text and controls, at 14 px, with 13 px helper text. Space Grotesk 600 sets headings: 32 px page titles, 20 px dialog titles, and 16 px bar and panel titles. Self-host the fonts. Do not load Google Fonts at run time, because the app has strict security headers (see `src/canvas-web/test/security-headers.test.ts`). Fall back to `system-ui`.
- Spacing: 4 px base, steps 4, 8, 12, 16, 24, 32, 48.
- Radius: 6, 8, 12, 14 px. Buttons and inputs 8 px, floating bars and panels 12 px, dialogs 14 px.
- Elevation: 1 = `0 2px 8px rgba(20,20,20,.08)` for bars and the rail. 2 = `0 12px 32px rgba(20,20,20,.16)` for menus and panels. 3 = `0 24px 64px rgba(20,20,20,.28)` for dialogs, over a `rgba(20,22,26,.45)` scrim.
- Controls are at least 36 px tall on the board chrome and 44 px in forms. Focus is a 2 px accent outline with 2 px offset.

## Quality bars

- WCAG 2.2 AA. Colour is never the only cue. The repo already runs axe-core in Playwright (ADR-0025). Keep those checks passing and extend them to new screens.
- A keyboard reaches every action. Keep every existing keyboard feature (view keys, keyboard move, delete and undo, panel focus and Escape).
- Keep every existing feature:
  - presence, with AI agents marked apart by a dashed square chip
  - the connection state, with the count of changes waiting while offline
  - viewers, who can't edit
  - technology notes, history, pain points, chat, proximity voice, and the tutorial
  - export and import of JSON
  - share, with invites and agent tokens
- Keep existing tests passing. Update e2e selectors only where the UI really changed, and keep accessible names stable where you can.

## Shared token names

The first UI feature creates `src/canvas-web/src/tokens.css` with CSS custom properties, imported once from `main.tsx`. Every later feature uses these names.

- Colour: `--es-ground`, `--es-board`, `--es-board-dot`, `--es-surface`, `--es-surface-sunken`, `--es-border`, `--es-border-strong`, `--es-divider`, `--es-text`, `--es-text-muted`, `--es-accent`, `--es-accent-hover`, `--es-accent-tint`, `--es-success`, `--es-warning`, `--es-warning-mark`, `--es-warning-fill`, `--es-warning-edge`, `--es-danger`, `--es-danger-fill`, `--es-danger-edge`, `--es-scrim`
- Type: `--es-font-body`, `--es-font-heading`
- Radius: `--es-radius-sm` (6 px), `--es-radius-md` (8 px), `--es-radius-lg` (12 px), `--es-radius-xl` (14 px)
- Elevation: `--es-elevation-1`, `--es-elevation-2`, `--es-elevation-3`

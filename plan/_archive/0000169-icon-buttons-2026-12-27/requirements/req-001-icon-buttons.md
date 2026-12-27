# REQ-001: Routine actions show as icon buttons

The human asked for icons over buttons with words, such as a pencil for edits and renames. Rows of word buttons took space on the board, the team page, and the share dialog.

## Acceptance criteria

- AC-1: the app has one small icon set of inline SVG outlines, coloured from `tokens.css`, with no new package.
- AC-2: a shared `IconButton` keeps its name in `aria-label`, with a hit target of 32 px or more and a visible focus ring.
- AC-3: hover shows the button's name in a tooltip after a short delay. A touch shows none.
- AC-4: keyboard focus shows the tooltip at once. Escape, a press, or a blur hides it. It stays inside the window.
- AC-5: routine actions become icon buttons on the board, the home page, the team page, the share dialog, and the side panels. Each keeps its old name.
- AC-6: primary actions and form submits keep their words, and the ADR records the rule.

## Out of scope

The dock toggles, menu items, the tutorial controls, and the voice controls keep their words.

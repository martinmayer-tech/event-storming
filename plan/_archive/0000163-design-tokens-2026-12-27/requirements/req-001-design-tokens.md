# REQ-001: Design tokens, self-hosted fonts, and base controls

The human approved a new app UI. Every later screen of the eighteenth goal needs one set of tokens, the two fonts, and the base controls.

## Acceptance criteria

- AC-1: `src/canvas-web/src/tokens.css` declares exactly the shared token names of the design handoff, with its light values. `main.tsx` imports it once.
- AC-2: the app serves Inter 400, 500, and 600 and Space Grotesk 500 and 600 itself, with their Open Font License. The page loads no font from another host, and `font-src 'self'` holds.
- AC-3: `styles.css` styles primary, secondary, and danger buttons, inputs, selects, the focus ring, a segmented control, dialogs over a scrim, and badges with the tokens.

## Out of scope

The board, the share panel, sign-in, the home page, and the account page. A dark theme.

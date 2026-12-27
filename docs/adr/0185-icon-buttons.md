---
title: "ADR 0185: Icon buttons and titles renamed in place"
summary: "Routine actions show as icon buttons with a tooltip, and primary actions keep their words. A press on a canvas name turns it into a field, on the board and on the home page."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0185 - Icon buttons and titles renamed in place

**Feature:** 0000169-icon-buttons
**Decided by:** the agent, from the human's request for icons and titles that a press edits
**Date:** 2026-12-27T15:40:00Z

## Context

The human asked for icons in place of word buttons, such as a pencil for edit and rename. They also asked that a press on a title edits its text, like the canvas name.

Rows of word buttons such as **Edit**, **Remove**, and **Cancel invite** took space on the team page, the share dialog, and the **Stickies** panel. The canvas name opened only through its **Rename** button, with **Save** and **Cancel** beside the field (ADR-0181). The home page offered no rename.

The base controls of ADR-0179 had no icon button. The tokens artboard gives the focus ring, a 2 px accent outline 2 px out, and the hover fill.

## Decision

### The rule for icons and words

- A routine action on one item takes an icon: edit, rename, delete, remove, duplicate, copy, close, revoke, cancel, withdraw, move, and resend.
- A primary action, a form submit, and an action whose icon would be unclear keep their words. Examples are **New canvas**, **Share**, **Invite**, **Add a person**, **Save**, **Save changes**, **Sign out**, **Change password**, and **Ask support**.
- Panel toggles in the dock, menu items, segmented controls, and the tutorial and voice controls keep their words. Those words name a place or a state, and an icon would hide it.

### The icon set

- `Icon.tsx` holds nine 24 px outline icons as inline SVG paths: pencil, bin, copy, close, plus, minus, fit, move, and mail. The app adds no icon package.
- Each icon draws in `currentColor` with a 2 px stroke, and hides from screen readers.

### IconButton

- `IconButton` is an `es-icon-button`, 32 px square with an 18 px icon. The sticky edit menu and the share dialog's close button grow it to 36 px, to match the controls beside them.
- The name lives in `aria-label`. The button keeps the name it had with words, such as "Rename canvas", "Delete {kind}: {text}", and "Cancel invite for {email}". Words such as **Duplicate**, **Delete**, and **Copy**, which named a button through its text, become its `aria-label`.
- The icon shows in `--es-text-muted`. Hover fills the button with `--es-surface-sunken` and darkens the icon. A danger button, such as delete or remove, turns `--es-danger` on `--es-danger-fill` on hover and focus.
- Keyboard focus shows the accent ring of the tokens artboard.

### The tooltip

- One tooltip element serves the whole page. `tooltip.ts` listens on the document for any element with `data-tooltip`. A button adds no state and no listener of its own, and a board of 2,000 stickies adds no React work.
- A mouse or pen hover shows the tooltip after 400 ms. Keyboard focus shows it at once. A touch shows none.
- Escape, a press, a scroll, a blur, or a pointer that leaves hides it. Escape still reaches the panel or dialog under the button.
- The tooltip sits 6 px under its button, or above it near the bottom of the window. It never crosses a side edge. Fixed placement keeps it clear of a panel that scrolls.
- The tooltip repeats the accessible name, so it hides from screen readers.
- The zoom buttons, which already drew minus and plus, take the same tooltip. **Fit** becomes an icon.

### Titles renamed in place

- A press on the canvas name in the board's top bar turns it into a text field in its place. The pencil beside it does the same, and is the keyboard path, so the title adds no tab stop.
- Enter or a blur saves the name. Escape leaves it as it was. Enter or Escape sends focus back to the pencil. After a blur, focus stays where the person put it.
- Enter on a name that breaks the rule shows the rule and keeps the field. A blur on such a name leaves the old name. The field has no **Save** or **Cancel** button.
- The level 1 heading stays for screen readers while the field shows.
- On the home page, a press on a card's name, or its pencil, renames the canvas in the same way. The card writes the name through `PUT /api/v1/canvases/{canvasId}/name`, shows it at once, and puts the old name back with an alert if the server refuses.
- The card's link covers the whole card, and the name and pencil sit above it. A press anywhere else on the card still opens the canvas. The link takes its name from the card's name and details, so a screen reader still hears the whole card.
- Only an owner or an editor gets a title they can press. A viewer, and a person whose invite is still pending, see plain text with no pencil and no hover fill. The server still refuses a viewer's rename (ADR-0181).
- The team page title, panel headings, and dialog titles name places, not things a person owns, so they stay plain text.

## Alternatives considered

- **An icon package such as an icon font or a React icon library.** Rejected. Nine paths cover every action, and a package adds weight and a font file to the policy.
- **The `title` attribute as the tooltip.** Rejected. It shows only on hover, after a long delay, and never on keyboard focus.
- **A tooltip in CSS on each button.** Rejected. A panel that scrolls clips it, and Escape cannot dismiss it.
- **A button around the title text.** Rejected. It would add a second tab stop for the same action as the pencil.
- **Keep Save and Cancel beside the field.** Rejected. A blur saves, so a press on **Cancel** would save first. Escape is the cancel path.

## Consequences

- Specs that read button text now read accessible names, and specs that pressed **Save** on the name press Enter.
- The home card's link holds the preview, and a stretched area covers the rest of the card. A spec that clicks a card clicks its link or its details.
- A blur saves a changed name, so a person who leaves the field with a new name keeps it.
- The hover tooltip is not hoverable itself. A pointer that moves onto it hides it. The button always keeps its name, so a person loses nothing.

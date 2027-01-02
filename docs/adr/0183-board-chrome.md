---
title: "ADR 0183: Board chrome"
summary: "The board fills the window. A top bar, a tool rail, a panel dock, side panels, a zoom control, a user menu, a share dialog, and an empty board float over it."
status: "accepted"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0183 - Board chrome

**Feature:** 0000167-board-chrome
**Decided by:** the agent, from the design the human approved
**Date:** 2026-12-27T10:00:00Z

## Context

The board page stacked every control in rows above a canvas of fixed height. The header held the name, the phase select, the status, the people, the share panel, and the canvas file buttons. The add form, the sticky list, and five panel toggles sat below it. The canvas took the space that remained.

The design handoff draws a different board in `Main.dc.html`, `EmptyBoard.dc.html`, and `Share.dc.html`. The canvas fills the window, and small surfaces float over it. A rail on the left adds stickies by drag. A dock at the bottom opens the panels at the right. The share panel becomes a modal dialog with roles as radios and a section for AI agents.

The read model sticky also drew its kind label across its cut top-left corner.

## Decision

### Layout

- `.board` covers the window and clips its content. `overflow: clip` stops focus and `scrollIntoView` from scrolling the board, which would shift the canvas under the pointer.
- The canvas fills the board. A CSS background behind a transparent canvas draws a dot grid at 24 px on `#f5f5f2`. It hides below 40% zoom. The scene moves the grid through custom properties on each view change.
- The scene draws a frame only after a change: a view change, a sticky update, a drag step, or a resize. PixiJS draws on every tick by default.
- The surfaces stack in this order, from the back.
  1. The canvas.
  2. The empty board.
  3. The rail, the dock, and the zoom control.
  4. The side column.
  5. The top bar, so the user menu and the share dialog cover open panels.

### Top bar

- The bar holds the **All canvases** link, the canvas name with **Rename**, and the phase switch.
- Then come the people here, the link state, **View only** for a viewer, **Share**, and the user menu.
- The phase switch is a fieldset with the hidden legend "Phase". A native radio covers each segment, so arrow keys move between phases and screen readers name the group.
- The link state keeps its words, such as "Connected". A mark beside them changes shape as well as colour. The unsynced count stays in the page and hides at zero.
- People show as round avatars with initials drawn from `data-initials`. The name stays the item's text, so a screen reader reads the name and not the initials. Agents show as dashed chips with the visible **Agent** badge.

### Tool rail and new stickies

- The rail lists the kinds of the phase. Each button draws the kind's outline at 35% alpha, as the board draws it, beside the kind name.
- A press adds an empty sticky of that kind in the middle of the view. A drag onto the board adds it where it lands. The drag carries the kind under `application/x-event-storming-kind`, so a drop of other data adds nothing.
- A double-click on empty board adds a sticky of the chosen kind, centred on the point. A double-click on a sticky adds nothing.
- Each new sticky opens its edit form in the **Stickies** panel, with the text field focused. In-place editing on the board belongs to a later feature.
- A viewer gets the legend in the rail's place, and the board ignores a drop or a double-click.
- A full canvas turns the rail off and shows the reason as a notice under the top bar.

### Panel dock and side panels

- The dock holds **Stickies**, **Pain points**, **History**, **Chat**, **Voice**, and **Tutorial**.
- **Stickies** is new. It holds the add form, **Undo delete**, and the sticky list with **Move**, **Edit**, and **Delete**. The design has no text view of the board, and the keyboard features of ADR-0025 need one, so the list stays. The panel starts closed.
- `SidePanel` portals each open panel into a column at the right and adds a **Close panel** button. The panels keep their own markup, focus rules, and Escape. Escape or **Close panel** returns focus to the dock button.
- Several panels stay open together and share the column. The tutorial asks the learner to open other panels while it stays open, so one panel at a time would break it.
- The panel slides in without a fade. Its text keeps full contrast from the first frame, and reduced motion turns the slide off.

### Zoom control

- The control holds "Zoom out", the level, "Zoom in", and **Fit**. The level button reads "Reset view, zoom level 100%" to a screen reader and shows "100%".
- The board opens with the canvas origin at (112, 80) on the screen, clear of the rail and the top bar. Reset and the `0` key go back there.
- **Fit** shows every sticky in the area that the chrome leaves clear, at 100% at most. With no sticky it resets the view.

### User menu

- The round button opens a menu that holds these items.
  - the person's name and team role
  - **Your account**, and **Team** for Owners and Admins
  - **Export JSON**, and **Import JSON** for editors
  - **Sign out**
- The menu is a disclosure of links and buttons, not an ARIA menu, so each item keeps its own role. Escape or a press outside closes it, and focus goes back to its button.
- The file input of **Import JSON** stays outside the popup, so the chooser still works once the menu closes.
- A refused board keeps the menu with no canvas file, so the person can still sign out.

### Share dialog

- **Share** opens a modal dialog titled with the canvas name. A scrim covers the board, Tab stays inside, and focus returns to **Share** on close.
- **Invite by email** takes an address and a role. **Editor** and **Viewer** are radios, with a line that says what each role may do.
- **Who has access** lists the members with **Remove**, and each invite with **Cancel invite**.
- **AI agents** lists each token with its role and end date, and **Revoke**. **Add an AI agent** opens the agent form, which keeps its permission select.
- A closing line says that a team role gives no access to boards.
- The dialog uses the same share and token routes as before.

### Empty board

- An editor's empty board shows a dashed target, "Start with what happened", **Add a domain event**, **Take the tutorial**, and a note about Import JSON. The rail marks the domain event with a dashed edge and a tint.
- A viewer's empty board reads "This board is empty".
- Presses outside the card reach the board, so a double-click still adds a sticky.

### Read model label

- The label of the read model starts 10 px lower, below its cut top corners.

## Alternatives considered

- **Drop the sticky list, as the design does.** Rejected. The list is the keyboard and screen reader view of the board.
- **One side panel at a time.** Rejected. The tutorial and the panel it asks for must stay open together.
- **An ARIA menu for the user menu.** Rejected. A menu role would hide that its items are links and buttons, and would need arrow-key handling that adds nothing here.
- **A PixiJS `TilingSprite` for the grid, with a frame on every tick.** Rejected. CI renders WebGL in software, where a full-window canvas drawn 60 times a second kept Chromium at about 380% CPU. Two boards in one test then ran ten times slower and timed out. The CSS grid and on-change frames bring an idle board to about 4%.
- **Keep the phase as a select.** Rejected. The design draws a segmented switch, and native radios give the same keyboard access.

## Consequences

- Specs that add stickies open the **Stickies** panel first. The e2e `signIn` helper opens it on a board, and `auth/board.ts` holds the other shared steps.
- Pixel checks on the canvas clip the shot to the open board between the chrome, because the chrome floats over the canvas.
- Specs that click the canvas add the home offset of (112, 80) to canvas positions.
- The share dialog is modal, so specs close it before they go back to the board.
- Accessible names changed. The phase uses radios in the group "Phase", and the role uses radios. "Withdraw" became "Cancel invite for {email}", and "Agents" became "AI agents". The share heading reads `Share “{name}”`.

## Revision

**Decided by:** agent
**Date:** 2027-01-02

ADR-0247 widens the Fit button. It reads **Zoom to fit** and takes every sticky, item, and frame, not the stickies only.

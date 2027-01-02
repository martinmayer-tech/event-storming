# Claude Design brief: the canvas UI

This brief asks Claude Design for the look and flow for the Event Storming canvas. Paste it into Claude Design, and point Claude Design at this repository. The code of the current UI is in `src/canvas-web/src`.

## The product

Event Storming is an open source web app for EventStorming workshops, as [eventstorming.com](https://www.eventstorming.com/) describes them. A canvas is an infinite board. Several people and AI agents edit it at the same time. Together they map how a system works, the technology under it, and its pain points.

The people who use it are workshop facilitators, domain experts, and developers. Many of them use Miro or FigJam every day, and they expect that level of polish.

## What is wrong now

The current UI looks like an unstyled HTML form:

- The page title is the canvas ID, a 36-character UUID.
- Every control is a default browser button. Six rows of them push the canvas into the bottom 60% of the screen.
- To add a sticky, you pick a kind from a dropdown, type in a text box, and click **Add sticky**.
- To edit a sticky, you open a form with fields for text, kind, note, and x and y coordinates.
- **Export JSON** has the same weight as **Share**.
- The empty canvas gives no hint about what to do first.
- The sign-in page is the stock Keycloak page.

## What to design

Design a full-screen canvas in the style of Miro or FigJam. Design these screens and states:

1. **The board.** The canvas fills the window. A floating tool rail holds the sticky kinds of the current phase. A slim top bar holds the canvas name, the phase, presence avatars, the connection state, and **Share**. A zoom control sits in a corner.
2. **The empty board.** It shows how to add a first domain event and offers the tutorial.
3. **Editing a sticky in place.** The person types on the sticky itself. Kind, technology note, and delete sit in a small menu next to the selected sticky.
4. **Side panels.** These are **History**, **Pain points**, **Chat**, **Voice**, and **Tutorial**. Each slides in from the side and leaves the board usable.
5. **The share dialog.** The owner or an editor invites a person by email as editor or viewer. Everyone sees who has access. Only the owner changes a role or removes anyone.
6. **The user menu.** It holds the person's name and team role, **Your account**, **Export JSON**, **Import JSON**, and **Sign out**. Owners and Admins also see **Team**.
7. **The sign-in page.** Keycloak takes a custom theme, so design it to match the app.
8. **The canvas list.** The app has no home page yet. Design one that lists the canvases a person can open and creates another.
9. **Your account.** A person sees their name, username, email, and team role. They can change their name and email, and change their password. An email change waits until the person confirms it from the email.
10. **The team page.** Owners and Admins manage the people in the team here. The next section sets out what it holds.

## The team page

The team page is the admin centre. It lists every person with their name, username, email, team role, and state. The state is active, waiting for the first sign-in, or removed.

Each person has one team role:

| Role | What the role can do |
|---|---|
| Owner | Adds, edits, and removes anyone, and makes people Owners or Admins. A team can have several Owners. |
| Admin | Adds, edits, and removes Members only. An Admin can't give anyone a team role. |
| Member | Uses boards. A Member doesn't see the team page. |

Design these parts of the page:

- **Add a person.** The form asks for a username, email, name, and team role. Keycloak then emails the person a link to verify their email and set a password.
- **Edit a person.** The form changes the name, email, or team role. Show **Send the set-up email again** for a person who hasn't signed in.
- **Remove a person.** Removal disables the account. The dialog asks who inherits the person's boards, from any person in the team, and says that the person loses access at once.
- **Restore a person.** Restore turns the account back on. The boards stay with the inheritor.
- **Actions a role can't take.** Hide them, or show them disabled with the reason. For example, an Admin sees no actions on an Owner.
- **Errors.** Show the reason in plain words: the email is in use, or the team would lose its last Owner.

The team role gives no rights on other people's boards. Board access comes only from **Share**, where a board owner or editor invites a person as editor or viewer.

## How people work on the board

- To create a sticky, drag a kind from the tool rail, or double-click the board.
- While a person edits a sticky, **Tab** saves it and creates the next sticky of the same kind to its right. That sticky leaves a gap and pushes nothing aside.
- **Shift+Tab** creates the next sticky to the left. **Enter** creates it below.
- **Escape** ends editing. **Tab** then moves keyboard focus as usual.
- Drag to move a sticky. Arrow keys move the selected sticky.
- **Delete** removes the selected sticky. **Ctrl+Z** or **Cmd+Z** brings it back.
- The **Draw tools** on the rail add shapes with text, pen and highlighter strokes, free text, and plain stickies in 12 colours. The eraser removes strokes (ADR-0241, ADR-0242).
- The **Connector** tool joins two items with a straight, elbow, or curved line. Drags snap to nearby edges, and **Arrange** lines up a selection (ADR-0243 to ADR-0246).
- **Mind map** grows with **Tab** and **Enter**. **Zoom to fit** and the minimap move the view. **Find** searches the board, and a tag filter dims the rest (ADR-0247 to ADR-0250).
- Drag the empty board, or scroll, to pan. A right-button or middle-button drag pans from anywhere. Pinch or **Ctrl** and scroll to zoom.

## What must not change

### Sticky kinds

The sticky colours and shapes follow eventstorming.com. The text on every sticky is `#1a1a1a`. Keep each kind's colour and outline:

| Kind | Fill | Outline |
|---|---|---|
| Domain event | `#ff9f1c` | Rectangle |
| Command | `#4fa3f7` | Arrow |
| Actor | `#fff275` | Small rectangle |
| Policy | `#c9a7eb` | Rounded |
| Read model | `#8fd694` | Cut top corners |
| External system | `#f7a1c4` | Hexagon |
| Aggregate | `#c4ece6`, with a `#7cc9bf` edge | Large rectangle with its four corners cut |
| Hotspot | `#ff3d9a` | Square turned 45 degrees |

### Phases

Each phase offers only some kinds in the tool rail:

- **Big Picture**: domain event, actor, external system, and hotspot.
- **Process Modelling**: every kind but aggregate.
- **Software Design**: all eight kinds.

### Features

The app must keep every feature it has now:

- presence, with AI agents marked apart from people
- the connection state, and the count of changes that wait to sync while offline
- viewers, who can look but not edit
- technology notes on any sticky
- history with board snapshots, pain points, chat, proximity voice, and the tutorial

### Quality

- Accessibility meets WCAG 2.2 AA. Colour is never the only cue for a sticky kind or a state.
- A keyboard reaches every action on the board.
- The canvas draws with PixiJS. Pan and zoom hold 60 frames per second with 2,000 stickies, so keep the board itself light. Avoid shadows, blur, or gradients on each sticky.

## What to hand over

- A clickable prototype of the screens above.
- Design tokens for colour, type, spacing, corner radius, and elevation.
- A spec for each component, with its states.
- A light theme. Show a dark theme too if it adds little work.
- An export of the handoff to Claude Code.

# Event Storming Canvas

A real-time EventStorming canvas. The goal is a canvas where humans and agents map how a system works, its technology, and its pain points. This version lets people in several browsers add, edit, move, and delete EventStorming stickies on one shared canvas. PostgreSQL keeps each canvas across restarts, and a canvas moves in and out as a JSON file. Editing continues through a lost link, and the browser keeps a local copy of each canvas. Each canvas shows who is on it and keeps a history of sticky changes, with agents marked as agents. People and agents near each other on the canvas chat in text. A canvas follows the EventStorming workshop formats, lists its hotspots and opportunities as pain points, and holds technology notes on stickies. An interactive tutorial teaches a session by doing each step on the canvas. The method follows [eventstorming.com](https://www.eventstorming.com/).

## Run locally

Start Docker, then run one command from the repository root:

```sh
docker compose up --build
```

- Canvas page: <http://localhost:5173>
- Sync server health: <http://localhost:1234/health>
- Keycloak, the test identity provider: <http://localhost:8080>
- Mailpit, the inbox for mail that Keycloak sends: <http://localhost:8025>

Compose starts a PostgreSQL 16 service with the named volume `pgdata`. The sync server waits for its health check, then reads `DATABASE_URL`. Compose binds the two web ports to `127.0.0.1`, so other machines can't reach them. A canvas survives `docker compose restart sync-server`. Compose also runs coturn on port 3478 for voice, bound to `127.0.0.1`.

Open the canvas page and sign in as a test user. The home page lists your canvases, and **New canvas** opens a new one at `/new`. **Start from a template** opens a new board from **Big Picture** or **Big Picture remote** (ADR-0193). The first user who opens a canvas becomes its owner. An editor renames a canvas by pressing its name, on the board or on its home page card (ADR-0185). The owner selects **Share** and invites another user by email as editor or viewer. That user finds the canvas on their home page, or opens the same `/c/{canvas-id}` URL (ADR-0181).

## Sign-in and test users

Compose runs Keycloak 26.4 with the test realm in `deploy/keycloak/eventstorming-realm.json` (ADR-0013). The realm holds three test users:

| User | Email | Password | Team role |
|------|-------|----------|-----------|
| `alice` | `alice@example.test` | `alice-test` | Owner |
| `bob` | `bob@example.test` | `bob-test` | Admin |
| `carol` | `carol@example.test` | `carol-test` | Member |

The realm also holds the `sync-server-team` client, whose service account manages people for the team API (ADR-0169). It sends mail to Mailpit, so the invitation to a new person shows in the Mailpit inbox (ADR-0172). The theme in `deploy/keycloak/themes/eventstorming` sets the wording of that email (ADR-0173). It also styles the sign-in pages to match the app, with the app's fonts and colours (ADR-0180).

These passwords and the Keycloak admin default exist for local runs and tests only. Never reuse the realm file in a shared deployment.

Each canvas has one owner, and any number of editors and viewers (ADR-0014):

- An owner shares the canvas, changes roles, and removes members. An editor invites new people as editor or viewer.
- An editor changes the canvas.
- A viewer reads the canvas and exports it, but the server drops any change from a viewer.
- The server refuses everyone else.

An invite turns into membership when a user with that verified email opens the canvas. A removed member loses the open connection within 1 s.

## Your account

Everyone chooses **Your account** in the user menu to open `/account` (ADR-0182).

- The page shows your name, username, email, and team role. Nobody changes their own team role.
- **Save changes** saves a new first or last name at once.
- A new email waits until you open the link that the server sends to the new address. Until then you keep your current email, and the page says so. Your current address gets a link that blocks the change. An Owner's new email also waits three days.
- **Change password** opens the sign-in page, where you choose a new password, and brings you back.
- The link to a new address needs the server's own mail settings, `SMTP_HOST` and the rest, in `deploy/server/README.md`.

## Team page

Owners and Admins choose **Team** in the user menu to open `/team`. The page lists every person with their team role and state.

- An Owner adds, edits, removes, and restores anyone, and gives any team role.
- An Admin does the same for Members only, and gives no team role.
- Removal asks who inherits the person's boards. Restore turns the account back on, and the boards stay with the inheritor.
- A new person gets an email to set a password. Locally it lands in Mailpit. On a server, it needs the SMTP settings in `deploy/server/README.md`.
- **Agent tokens** on the Team page opens `/team/agent-tokens` (ADR-0194). It lists every agent token with its kind, board, permission, issuer, and end date.
- Revoke any token there, and its agent loses every board at once. **Create a team token** issues a token that creates its own boards. The page shows the secret once.

## Settings

| Variable | Used by | Effect |
|----------|---------|--------|
| `DATABASE_URL` | Sync server | PostgreSQL connection string. Compose sets it. Without it the server exits, unless `SYNC_STORAGE=memory`. |
| `SYNC_STORAGE` | Sync server | `memory` keeps canvases in server memory and needs no database. Use it for development only. A restart then loses every canvas. |
| `POSTGRES_PASSWORD` | Compose | Password for the database user. The default suits local use only. |
| `KEYCLOAK_ADMIN_PASSWORD` | Compose | Password for the Keycloak `admin` user. The default suits local use only. |
| `OIDC_ISSUER` | Sync server | Token issuer, such as `http://localhost:8080/realms/eventstorming`. Without it the server exits. |
| `OIDC_AUDIENCE` | Sync server | Required token audience. Default `sync-server`. |
| `OIDC_JWKS_URL` | Sync server | Key set address. Default: the issuer plus `/protocol/openid-connect/certs`. |
| `ALLOWED_ORIGINS` | Sync server | Comma-separated web origins that may connect, such as `http://localhost:5173`. Without it the server exits. |
| `VITE_OIDC_AUTHORITY` | canvas-web build | Identity provider address. Default `http://localhost:8080/realms/eventstorming`. |
| `VITE_OIDC_CLIENT_ID` | canvas-web build | OpenID Connect client. Default `canvas-web`. |
| `VITE_CONNECT_ORIGINS` | canvas-web build | More origins that the page may call, separated by commas. Set it when your identity provider serves its endpoints from another origin (ADR-0155). |
| `PORT` | Sync server | Listen port. Default 1234. |
| `PROXIMITY_PUBLIC_URL`, `PROXIMITY_URL`, `PROXIMITY_TOKEN_URL`, `PROXIMITY_CLIENT_ID`, `PROXIMITY_CLIENT_SECRET` | Sync server | The proximity service for voice and chat (ADR-0213). Set all five or none. Compose sets the local service. Without them, voice is unavailable and the rest works. |
| `TEAM_CLIENT_SECRET` | Sync server | Secret of the Keycloak client that manages people (ADR-0169). Compose sets the one in the test realm. Without it the team API answers 503. |
| `KEYCLOAK_URL` | Sync server | Keycloak address that the server reaches. Compose sets `http://keycloak:8080`. Default: the start of `OIDC_ISSUER`. |

## The board

The board fills the window, and its controls float over it (ADR-0183).

- **Top bar:** the link back to your canvases, the canvas name, and the **Workshop format** switch. Press the name, or the pencil beside it, to rename the canvas in place. Enter or a press elsewhere keeps the name, and Escape leaves it. Then come the people here, the link state, **Share**, and your menu.
- **Tool rail:** one button per kind of the workshop format, on the left. Press one to add that kind in the middle of the view, or drag it onto the board to add it where you drop it. Hover over a button, or focus it by keyboard, to see a guide to its kind. The guide says what the kind means, how to name it, and its colour (ADR-0188).
- **Board structure:** under the kinds, the rail adds a **Lane**, a **Frame**, or a **Label** (ADR-0190). A lane is a named band across the board. Drag its name tab to move it and its bottom handle to resize it. A frame is a named area. Drag its title to move it with everything inside it, and its corner handle to resize it. A label is free text with no card.
- **Double-click** empty board to add a sticky of the chosen kind there. A new sticky opens for typing on the board itself (ADR-0184).
- **Select** a sticky with a press. Its edit menu floats above it with **Change kind** and the **Duplicate** and **Delete** icons. A press on empty board clears the selection.
- **Select many:** drag on empty board with the left button to draw a box. Each sticky the box touches joins the selection. Shift with a press adds a sticky or takes it out, and Ctrl+A or Cmd+A selects them all. Escape clears the selection (ADR-0189).
- **Act on the group:** drag any selected sticky to move them all. A bar under the top bar shows the count, a kind picker, and the **Duplicate**, **Delete**, and **Clear selection** icons. Delete removes the group too, and Ctrl+Z undoes each group action as one step. A box that holds a whole frame selects the frame too, and the group drag carries it.
- **Connect two stickies:** select one, then Shift and press the other. The bar's **Connect** icon draws an arrow from the first to the second, and the arrow follows them as they move. With the pair selected again, **Remove the connector** takes it away. Deleting a sticky removes its arrows, and Ctrl+Z brings both back.
- **Pivotal events:** a domain event's edit menu has a **Pivotal event** toggle. Mark only the 4 or 5 events where the business moves into its next phase. A pivotal event draws larger, with a dashed dark grey boundary line across the whole board, lanes or not. The **Pivotal events** panel lists them in timeline order, and a click centres one (ADR-0199).
- **Text on the sticky:** long text wraps, shrinks, and ends with an ellipsis, so it never leaves its sticky. Hotspots and opportunities turn their text with the diamond. The edit form keeps the full text (ADR-0199).
- **Run a workshop:** the top bar shows the Big Picture steps as dots, with the current step, a shared timer, and a follow line (ADR-0191). The **Workshop** panel lets the owner set the step, run the timer, start **Follow me**, and hold hotspots back until the problems step.
- **Vote:** the owner starts a vote with two votes each by default. Owners and editors vote on hotspots and opportunities in **Pain points**. Each person sees only their own votes until the owner reveals them, and then the list ranks the results.
- **Walk-through ticks:** a domain event's edit menu has a **Validated** toggle, and a hotspot's has **Resolved**. The **Workshop** panel counts validated events and open hotspots.
- **Agent changes:** an agent's batch lands as finished work (ADR-0197). It packs stickies close along the timeline, each with a small offset, so the wall looks hand-placed and neighbours may overlap at an edge (ADR-0200). A short notice names the agent and what it added, then fades with no click. The **History** panel lists each batch under **Agent batches**. **Show** fits the view to the batch. Owners and editors select **Undo** to remove the whole batch, and Ctrl+Z brings it back. An agent's tidy and a pivotal event that made room list there too, with what they moved. **Undo** puts those stickies back in one step (ADR-0202). Viewers see the list without **Undo**.
- **Rich content:** the text editor of an item has **Bold**, **Italic**, **List**, and **Link**, or Ctrl or Cmd with B, I, or K. **Table** places a grid, and Tab moves between its cells. **Upload**, a paste, or a drop adds an image or a file of up to 10 MB. **Paste** turns lines into stickies and one address into a link card (ADR-0251 to ADR-0255).
- **Rephrase:** the edit menu of each sticky but a label has a **Rephrase** toggle. It draws a small flag on a sticky whose words need another try, without making it a hotspot (ADR-0193).
- **Wrap-up check:** the **Workshop** panel checks the board before the session ends. It counts 100 to 200 events, at least one hotspot, and at least one external system. The owner ticks that someone asked the room what is missing. Each row reads **Met** or **Not met**.
- **Templates:** **Big Picture** starts a board with four milestone events, two lanes, and a frame for definitions. **Big Picture remote** adds a braindump frame, one frame per section, and the remote recipe. Rename the milestones to fit your story.
- **Authors and pins:** each sticky shows its author's name in small text, and an agent's sticky shows its token name. **Pin my interest** in the edit menu adds your avatar to a sticky. The **Workshop** panel lists the people, and **Show author names** hides the names.
- **Type on a sticky:** double-click it, or select it and press Enter. Escape or a press elsewhere writes the text. While you type, Tab adds the next sticky to the right, Shift+Tab to the left, and Enter below, each of the same kind. A hint under the sticky lists these keys.
- Each sticky casts a soft shadow down and to the right, and a deeper one while you drag it. Below 50% zoom the shadows hide with the text. The selected sticky shows a blue edge.
- **Panel dock:** **Stickies**, **Pain points**, **Pivotal events**, **Structure**, **Workshop**, **History**, **Chat**, **Voice**, and **Tutorial**, at the bottom. **Pivotal events** jumps to each pivotal event. **Structure** lists lanes and frames, and renames, finds, or deletes each one. Its **Tidy up** button, for owners and editors, lines the board up on a tight grid with no overlap in one undo step (ADR-0197, ADR-0200). Events run left to right, one row per lane, with people and systems above and problems below. Each panel slides in at the right, and several can stay open together.
- **Zoom control:** "Zoom out", the zoom level, "Zoom in", and the **Fit** icon, at the bottom left. The level resets the view to 100%. **Fit** shows every sticky.
- **Your menu:** **Your account**, **Team** for Owners and Admins, **Export JSON**, **Export image**, **Export PDF**, **Export report**, **Import JSON**, and **Sign out**.
- An empty board offers **Add a domain event** and **Take the tutorial**.
- Routine actions, such as edit, delete, duplicate, copy, and close, show as icons. Each icon names itself in a tooltip on hover and on keyboard focus. Primary actions such as **Share** and **Save** keep their words (ADR-0185).
- A viewer sees the legend where the rail would be, and no tool that edits.

## Sticky kinds

The kinds follow the DDD Crew legend (ADR-0006). Each sticky shows its kind name above its text. Each kind also has an outline at every zoom. The first eight kinds each have their own outline and size, so colour is never the only cue (ADR-0025). The book kinds come in pairs that share a shape: hotspot and opportunity, and value created and destroyed. Each pair differs in lightness as well as colour (ADR-0188). The legend shows the same outline beside each name.

| Kind | Colour | Size (px) | Outline |
|------|--------|-----------|---------|
| Domain event | orange `#ff9f1c` | 160 by 100 | rectangle |
| Command | blue `#4fa3f7` | 160 by 100 | arrow, pointed on the right edge |
| Actor | yellow `#fff275` | 100 by 80 | rectangle |
| Policy | lilac `#c9a7eb` | 220 by 100 | rounded corners |
| Read model | green `#8fd694` | 160 by 100 | both top corners cut |
| External system | pink `#f7a1c4` | 220 by 100 | hexagon, both sides pointed |
| Aggregate | teal `#2ec4b6` | 220 by 160 | octagon, with its four corners cut |
| Hotspot | purple `#d65cff` | 120 by 120 | square turned 45 degrees, a diamond |
| Opportunity | green `#4cd17a` | 120 by 120 | square turned 45 degrees, a diamond |
| Value created | light green `#b5e550` | 140 by 80 | rounded corners |
| Value destroyed | red `#ff6b6b` | 140 by 80 | rounded corners |
| Glossary | pale blue-grey `#dde6f3` | 240 by 120 | rectangle |

- **Add:** use the tool rail or a double-click, then type the text on the sticky. Or open **Stickies**, pick a kind in the palette, type the text, and select "Add sticky". The palette shows each kind's icon to the left of its name. Arrow keys, Enter, Escape, and the first letters of a name work in it (ADR-0188). If a new sticky lands off screen, the view pans to show it (ADR-0186).
- **Edit:** type on the sticky, or use its edit menu. Or select "Edit" next to a sticky in the list of the **Stickies** panel. Change the kind, the text, the technology note, or the x and y position, then save.
- **Move:** drag the sticky on the canvas, or set x and y in the edit form. By keyboard, select "Move" in the list and press the arrow keys.
- **Delete:** select "Delete" in the sticky's edit menu, or next to the sticky in the list. Or select the sticky and press Delete, or Backspace on a Mac. Ctrl+Z brings it back (ADR-0186).

Stickies from an older canvas with no kind show as domain events.

A glossary sticky holds what a term means to the group, such as "Booking: a held seat". Place it below the flow. Every workshop format offers it (ADR-0193).

## Workshop formats, pain points, and notes

The canvas follows the EventStorming workshop formats of eventstorming.com (ADR-0024, ADR-0198). The method keeps "phase" for a stage of the business flow between two pivotal events.

| Workshop format | Kinds in the palette and legend |
|-------|---------------------------------|
| Big Picture | Domain event, actor, external system, hotspot, opportunity, value created, value destroyed, and glossary |
| Process Modelling | The Big Picture kinds plus command, policy, and read model |
| Software Design | Every kind |

- **Workshop format:** an owner or an editor picks the format in the **Workshop format** switch of the top bar. Every browser on the canvas follows. A viewer sees it disabled. A new or older canvas starts at Big Picture.
- The format guides the palette and legend only. A sticky of another kind still shows, stays editable, and keeps its kind.
- **Pain points:** select "Pain points" to list every hotspot and opportunity together, top to bottom, then left to right. Each item starts with its kind, such as "Opportunity: Self-service returns". Choose one to centre the view on it. A blank one reads "Untitled" (ADR-0188).
- **Technology note:** the edit form holds a "Technology note" of up to 500 characters. Clear the field to remove it.
- A sticky with a note shows a small "T" tag in its top-right corner. The list adds "Technology note:" and the note after the text.

## Export and import JSON

The "Canvas file" group in your menu on the board moves a canvas in and out as a file.

- **Export:** select "Export JSON". The browser downloads `{canvas-id}.json`. The file holds the format, version 2, the canvas id, the export time, the workshop format as `workshopFormat`, and every sticky with its note. It also holds the name, when the canvas has one.
- **Import:** select "Import JSON" and choose a version 1 or 2 file. The page adds each sticky whose id the canvas lacks, and keeps the stickies it holds. A file that names a workshop format sets it. Older files that name a `phase` still work. The name in a file applies only to a canvas with no name of its own. The status line reads, for example, "Imported 2 stickies. Skipped 0."
- A repeat import adds nothing, because each id exists.
- The page checks the whole file first. A file over 5 MB or one with a bad field shows "Import failed" and a reason. It changes nothing.

## Export an image

Select **Export image** in your menu on the board to save the board as a picture (ADR-0203).

- **Format:** PNG or SVG. The file takes the board's name, such as `online-shop.png`.
- **Area:** the whole board, the current view, the selected stickies, one frame, or one lane.
- **Scale:** 1x, 2x, or 4x for a PNG. The dialog shows the size in pixels.
- **Background:** plain, or transparent.
- **Include:** lanes, frames, connectors, pivotal lines, author names, and the grid. Every part but the grid starts on.
- A picture past 16,384 pixels a side or 64 megapixels shows a message and exports nothing. Choose a smaller scale or area.
- The picture looks like the board, with its dashed pivotal lines and fitted sticky text. The server draws pictures for agents with the same code.

## Print a poster

Select **Export PDF** in your menu on the board to print the board as a PDF poster (ADR-0208).

- **Tiled pages:** A4 or Letter at 50, 75, or 100 percent of the screen size. Neighbouring pages share a 10 mm strip. Crop marks, a cut line, and a footer on each page show where it goes.
- **One poster sheet:** A0, A1, A2, or A3, with the board scaled to fit.
- **Cover page:** the board name, the format, the date, a legend of the kinds in use, and a map of the pages.
- **Area and include:** the same choices as **Export image**.
- The dialog shows the page count and how high sticky text prints. It refuses a poster past 100 pages and warns when text would print under 2 mm.
- The PDF embeds the Inter font, so you can search and copy its text.

## Export a report

Select **Export report** in your menu on the board to save a wrap-up report (ADR-0208).

- **Markdown report:** the wrap-up check, the format guide, and the timeline per lane. It also lists the pivotal events and the stretches between them, and each hotspot and opportunity with its event. The vote results, the reactions, and the glossary follow. A picture of the board sits at the end unless you untick it.
- **CSV of every sticky:** one row per sticky with its kind, text, lane, frame, author, event, ticks, votes, and reactions. A cell that a spreadsheet would read as a formula starts with an apostrophe.
- Vote results show only after the reveal, and hidden reactions stay hidden, as on the board.
- Agents read the same report through the REST API and the MCP server.

## Pan and zoom

- **Pan:** scroll with a mouse or trackpad, or drag with the right or middle button from anywhere, over a sticky too. The browser menu stays closed on the canvas. A left drag on empty canvas draws a selection box for a person who edits, and pans for a viewer (ADR-0189).
- **Zoom:** hold Ctrl (or Cmd on macOS) and scroll, or pinch on a trackpad. The zoom follows the pointer.
- **Touch screen:** drag with two fingers to pan, and pinch to zoom about the point between them. One finger draws a selection box for a person who edits, and pans for a viewer. The second finger cancels what the first began (ADR-0236).
- **Zoom buttons:** "Zoom out" and "Zoom in" zoom about the centre of the canvas. The zoom level between them shows the scale and resets the view. **Fit** shows every sticky in the area that the controls leave clear, at 100% at most.
- The zoom runs from 10% to 400%. Below 50%, the text labels hide. Each shape keeps its colour, size, and outline.
- Each browser keeps its own view. A reload resets it to 100%, with the canvas origin clear of the rail and the top bar.

## Keyboard

Every canvas action works without a mouse (ADR-0025).

| Where focus is | Key | Action |
|----------------|-----|--------|
| "Canvas view" region | Arrow keys | Pan the view by 50 px. Hold Shift for 200 px. |
| "Canvas view" region | `+` or `=` | Zoom in, as "Zoom in" does |
| "Canvas view" region | `-` | Zoom out, as "Zoom out" does |
| "Canvas view" region | `0` | Reset the view, as "Reset view" does |
| "Move" button, pressed | Arrow keys | Nudge the sticky by 10 canvas px. Hold Shift for 50 px. |
| "Move" button, pressed | Enter or Escape | End move mode. Leaving the button ends it too. |
| Stickies, History, Chat, Voice, Tutorial, or Pain points panel | Escape | Close the panel and return focus to its toggle |
| Share dialog or your menu | Escape | Close it and return focus to its button |
| Sticky edit form | Escape | Cancel the edit, as "Cancel" does |
| "Canvas view" region, a sticky selected | Enter | Open its text on the sticky |
| "Canvas view" region, a sticky selected | Escape | Clear the selection |
| "Canvas view" region or the Stickies list | Ctrl+A or Cmd+A | Select every sticky (ADR-0189) |
| "Canvas view" region, stickies selected | Delete or Backspace | Delete the selection. Ctrl+Z brings the group back in one step. |
| Text on a sticky | Tab, Shift+Tab, or Enter | Write the text and add the next sticky to the right, to the left, or below |
| Text on a sticky | Escape | Write the text and give focus back to the "Canvas view" region |

- Tab to the "Canvas view" region first. The keys act only while it holds focus.
- Owners and editors see a "Move" button beside each sticky in the list. A viewer sees none.
- After each nudge, a screen reader hears the kind, the text, and the new position. It never hears the technology note.
- Opening a panel moves focus to its heading, such as "History" or "Pain points". The share dialog moves focus to its title and keeps Tab inside it.

## Offline editing

The page keeps working when the link to the sync server drops (ADR-0016, ADR-0017).

| Link state | Meaning |
|------------|---------|
| **Connected** | The page and the server exchange changes |
| **Reconnecting** | The link dropped, and the page tries again |
| **Offline** | A reconnect failed, or the browser reports no network |

- Beside the state, the page counts the unsynced changes, such as "2 unsynced changes". The count falls to 0 when the server holds them. It counts changes made since the page loaded. After a reload, restored edits still sync but do not count.
- The page retries at most 5 s apart, and at once when the browser comes back online. Edits reach the server within 10 s after the link returns.
- The page renews the sign-in token before each reconnect. The sync server refuses an expired token at once.
- The browser keeps a local copy of each canvas in IndexedDB, one per user and canvas. Unsynced edits survive a reload or a closed tab.
- A page that loads with no server shows the local copy. It allows edits only when the user was last an owner or an editor.
- An offline reload works only while the stored sign-in is valid, 300 s in the test realm. Sign-in needs the identity provider.
- Sign-out deletes every local copy in the browser. A `forbidden` refusal deletes the copy of that canvas. Nothing else clears a copy.

When two people change the canvas while apart, Yjs merges their changes:

- Changes to different stickies, or to different fields of one sticky, all stay.
- A delete wins over a concurrent move or edit of the same sticky.
- When both change the same field of one sticky, one value wins on every copy. Yjs picks it by client id, not by time, so the later edit can lose.

## Presence and history

The canvas page shows who works on the canvas and what changed (ADR-0023).

- **People on this canvas:** the list names each person and agent on the canvas. Persons come first, then agents. An "Agent" badge marks each agent.
- A person is present while a page holds the canvas open. An agent is present while it holds a connection or an event stream, and for 60 s after each REST call.
- A person's name is the verified `preferred_username` from the sign-in token, cut to 64 code points. An agent's name is its token name. No name ever shows an email.
- **History:** select "History" to open the panel. Each row names the actor, the action, an excerpt of the sticky text, and the age, such as "2 min ago". New changes arrive at the top while the panel is open. "Load older" reads the next 50 entries.
- The server records each add, edit, move, and delete of a sticky, from every writer. A move or a kind change counts as an edit. Edits by one actor to one sticky within 5 s merge into one entry.
- PostgreSQL keeps the newest 10,000 entries of each canvas. The presence list lives in server memory and resets on restart.
- Agents read the same data through `GET /presence` and `GET /history`, or the MCP tools `list_presence` and `get_history`.

## Proximity chat

People and agents near each other on the canvas chat in text (ADR-0035). The proximity service carries chat with voice (ADR-0213).

- Select **Chat** to open the panel. Type a message and press Enter to send it. Shift+Enter adds a line break.
- A message comes from the centre of your view. The panel shows the messages sent within 1,000 canvas units of your view centre.
- Proximity only filters the panel. Every member of the canvas can read every message through the API.
- A message holds 1 to 500 characters. Each person or agent may send 10 messages per 10 s.
- The proximity service keeps the latest 200 messages of each canvas for 24 hours, in memory. A restart of the service clears chat.
- If the proximity service is down, the panel says that chat is unavailable. The rest of the canvas still works.
- Agents send and read chat through `POST` and `GET /api/v1/canvases/{canvasId}/chat`, or the MCP tools `send_chat` and `read_chat`.

## Proximity voice

People near each other on the canvas talk by voice. The proximity service of [proximity-voice-service](https://github.com/martinmayer-tech/proximity-voice-service) carries it (ADR-0213).

- Select **Voice**, then **Join voice**. The browser asks for the microphone only then.
- You hear the nearest 20 people in voice within 1,000 canvas units of your view centre. A voice fades with distance and ends past 1,200 units.
- The "Talking with" list names each person you hear. **Mute** stops your microphone, and **Leave voice** ends voice.
- Audio passes through the voice server of the proximity service, and nobody records it. On strict networks, coturn relays it.
- The sync server gives each person a one-time ticket into the space of the canvas. Agents get no ticket, so they cannot join voice.
- A person who loses access to the canvas leaves voice at once.
- If the proximity service is down, the **Voice** panel says so, and everything else on the board still works.

## Direct and group chat and voice

You can also chat and talk with one person or a fixed group of a board (ADR-0216).

- In **Chat**, choose **People** to message someone with access to the board. Choose **Groups** to open a group you belong to.
- The board owner makes, edits, and deletes groups under **Groups** in **Share**. The owner picks members from the people and agents with access.
- The sync server stores these messages for as long as the board lasts. They wait for people who are offline, and only members read them.
- The **Chat** button and each view show how many messages you haven't read.
- In **Voice**, pick a conversation under **Talk with**, then **Switch voice**. You talk in one place at a time, so the switch leaves your current voice first.
- If a switch fails, the panel says so, and you're in no voice. It never puts you back in nearby voice without telling you.
- Someone who leaves a group, or the board, leaves its voice at once.

### Production deployment

To run the whole app on one Linux server, follow [the guide to one server](deploy/server/README.md). It adds a TLS proxy, Keycloak, and hourly backups (ADR-0165, ADR-0228). Its scripts update the app with a rollback and rebuild a lost server (ADR-0226, ADR-0227). [The backup files](deploy/azure-backup/README.md) keep encrypted copies in Azure Storage (ADR-0167). Terraform files create such a server at [OVHcloud](deploy/ovh/README.md) (ADR-0168) or [AWS](deploy/aws/README.md) (ADR-0166). The rest of this section describes the parts below it, for a deployment with a proxy and a sign-in service of your own.

`docker-compose.yml` alone suits one machine. It runs a test sign-in service with published passwords. A shared deployment adds `deploy/coturn/compose.production.yml`, which removes that service (ADR-0046, ADR-0152).

```sh
docker compose -f docker-compose.yml -f deploy/coturn/compose.production.yml up -d
```

The command needs Docker Compose 2.24 or later and your own OpenID Connect provider. Set these variables first. They have no defaults, so Compose stops and names any missing one.

| Variable | Effect |
|----------|--------|
| `OIDC_ISSUER` | Issuer URL of your identity provider. The page signs people in there, and the server trusts its tokens. |
| `ALLOWED_ORIGINS` | Public origin of the canvas page, such as `https://canvas.example.com` |
| `VITE_SYNC_URL` | Public URL of the sync server, such as `wss://sync.example.com` |
| `POSTGRES_PASSWORD` | Random database password. Use letters and digits only, because it becomes part of a URL. |
| `TURN_SECRET` | Random shared secret of at least 16 characters |
| `TURN_EXTERNAL_IP` | Public IPv4 address of the host |
| `TURN_REALM` | TURN host name, such as `turn.example.com` |
| `TURN_TLS_DIR` | Folder with `cert.pem` and `key.pem` for that host name. coturn mounts it read-only. |

- Your provider needs a public client with PKCE, `canvas-web` by default, and access tokens with the audience `sync-server`. Set `VITE_OIDC_CLIENT_ID`, `OIDC_AUDIENCE`, or `OIDC_JWKS_URL` when yours differ.
- The canvas page and the sync server listen on `127.0.0.1`, ports 5173 and 1234. Put a reverse proxy with TLS in front of both. For the sync server, let it pass WebSocket upgrades, accept bodies of 6 MiB, and keep quiet sockets open. `deploy/server/Caddyfile` shows a working set-up.
- The page sends a Content Security Policy that names the sync server and the issuer. Let the proxy add `Strict-Transport-Security`, and no second policy (ADR-0155).
- The page keeps the `VITE_` values and the issuer from its build. After a change, add `--build` to the command.
- PostgreSQL reads `POSTGRES_PASSWORD` only when it creates the `pgdata` volume. For an older volume, change the password in the database first with `ALTER USER`.
- coturn serves TLS on 5349 and plain TURN on 3478. It relays on UDP ports 49160 to 49200. Open these ports in the firewall.
- coturn refuses relays to private, loopback, and other special-purpose address ranges. If other machines of yours have public addresses, add a `--denied-peer-ip` line for each (ADR-0153).
- One person holds at most 12 relays, and the server at most 40. A full relay answers 486.
- The Compose files pin coturn 4.19.2. Watch the coturn releases for security fixes, and raise the version in both files.
- Renew the certificate before it expires. Replace `cert.pem` and `key.pem` in `TURN_TLS_DIR`. Within 60 s, `coturn-cert-reload` sends coturn a reload signal, and live calls keep running (ADR-0136).

#### Rehearse the deployment

`pnpm rehearse` runs the files of `deploy/server` on one machine and then removes them (ADR-0164). Two browsers sign in and share an edit, and coturn hands out a relayed address over TLS. The command then restores a backup from an encrypted copy (ADR-0167). Run `pnpm --filter @event-storming/e2e exec playwright install chromium` once first. `pnpm rehearse:ops` rehearses an update with a rollback, then times a rebuild from a backup (ADR-0226, ADR-0227).

- The command uses ports 8543 and 15349 on `127.0.0.1`, so your local stack can keep running.
- Give Docker more than 2 GiB of memory. With 2 GiB shared with other containers, the stack never started.
- On a Mac, macOS can ask whether your terminal may use the microphone. The test uses a fake one, so you can refuse. If the test fails while the question is open, run it again.
- CI runs the rehearsal on each pull request.
- The rehearsal covers no public network, DNS, firewall, or public certificate. Test those on your own host.

## Tutorial

The tutorial teaches an EventStorming session by doing each step on a real canvas (ADR-0038).

- Select **Tutorial** to open the panel. Each step names its task. When the canvas meets a checked step, the panel reads "Step complete".
- The steps follow the session order from eventstorming.com. The panel shows the section of each step above the step count.
  - **Big Picture:** the steps follow the book (ADR-0193). Choose the format and start from milestones with **Add milestones**. Hold hotspots back, explore without discussion, and enforce the timeline. Mark pivotal events and lanes, and add people and systems. Walk through the story, find problems and opportunities, vote, and check the result.
  - **Process Modelling:** choose the format, then add a command, a policy, and a read model.
  - **Software Design:** choose the format, then add an aggregate.
  - **Technology:** add a technology note to a sticky.
  - **Collaboration:** invite a person with **Share**, see them in the list of people, and open **History**.
  - **Proximity:** send a message with **Chat**, then open **Voice** and select **Join voice**. Both reach only people within 1,000 canvas units of your view centre. The voice step completes once a second person in voice near you receives your voice with Mute off. If you are alone in voice, select **Skip step**.
  - **Wrap-up:** review the finished canvas.
- Each step that adds, moves, or notes stickies counts only work done since the step began. The tutorial therefore works on a canvas that already holds stickies.
- Work by any collaborator counts.
- The Collaboration steps count invites and **History** openings in this browser tab. The chat step counts sent messages there. The voice step reads the WebRTC stats of each voice link. Each count covers only actions since its step began. The browser saves them with your step, so a reload keeps a finished step finished. Only the canvas owner can invite, so others skip that step.
- **Next** moves on once a step is complete. **Skip step** passes a step that is not complete. **Back** returns one step, and **Restart** returns to the first.
- The sync server keeps your step for each canvas, so another browser resumes it too. The browser keeps a copy, which works when the server does not answer. Sign-out clears the browser copy only.
- A viewer reads the steps but needs a canvas they can edit to do them.

### Usability testing

`docs/usability/` holds a kit to test the app with real EventStorming facilitators (ADR-0140).

- The [test plan](docs/usability/test-plan.md) sets the goals, participants, tasks, and measures for one round.
- The [session script](docs/usability/session-script.md) guides the moderator through each tutorial step.
- The [findings template](docs/usability/findings-template.md) records results with participant codes, never names.

## Agent API

Programs and AI agents can read and edit a canvas. [`docs/agent-api.md`](docs/agent-api.md) explains every route, with `curl` examples.

- The canvas owner issues an agent token in the **AI agents** section of the **Share** dialog. Each token works on one canvas with the editor or viewer role. The form asks for the **Agent token name**, the name the agent shows on the board, and the **Token permission**.
- A team Owner or Admin issues a team token on the **Agent tokens** page. It creates boards through `POST /api/v1/canvases` and works only on those. The person who issued it owns each board (ADR-0194).
- `POST /api/v1/canvases/{canvasId}/sticky-batches` adds up to 200 stickies as one batch, laid out as a dense timeline (ADR-0200).
- The page shows the secret once. Copy it to a safe place. Revoke a token to close its connections within 1 s.
- An agent calls the sticky, format, name, export, and import routes under `/api/v1`. It sends the token in the `Authorization: Bearer` header.
- The event stream at `/api/v1/canvases/{canvasId}/events` sends each sticky change as JSON, with the person or agent that made it.
- `GET /api/v1/canvases/{canvasId}/stickies?kind=hotspot` lists the pain points. `GET` and `PUT /api/v1/canvases/{canvasId}/format` read and set the workshop format. The `/phase` routes stay as deprecated aliases (ADR-0198). `GET` and `PUT /api/v1/canvases/{canvasId}/name` read and set the name.
- `GET /api/v1/canvases/{canvasId}/presence` lists who is on the canvas. `GET /api/v1/canvases/{canvasId}/history` reads the change history, newest first, one page at a time.
- The server checks every update from every writer against the canvas schema. A page whose change the server refuses asks for a reload.

## MCP server

Agents in an MCP host can use the canvas through tools instead of HTTP. [`docs/agent-mcp.md`](docs/agent-mcp.md) explains the set-up and every tool.

```sh
EVENT_STORMING_CANVAS=team-board EVENT_STORMING_TOKEN='esa_...' \
  node src/agent-mcp/bin/event-storming-mcp.mjs
```

- The server speaks MCP over stdio. The MCP host starts it as a child process, with the bin `event-storming-mcp`.
- `EVENT_STORMING_URL` takes the web address of the app, with or without `https://`, and the server finds the sync server (ADR-0196). It defaults to `http://localhost:1234`. With a board token, `EVENT_STORMING_CANVAS` names its canvas. With a team token, leave it out, and the agent creates or opens a board.
- The 63 tools list, read, add, update, and delete stickies, export and import the canvas, and read changes through `get_changes`. `list_presence` and `get_history` read presence and the change history. `get_format` and `set_format` read and set the workshop format, and the deprecated `get_phase` and `set_phase` still work (ADR-0198). `get_canvas_name` and `set_canvas_name` read and set the canvas name (ADR-0181). `send_chat` and `read_chat` send and read proximity chat (ADR-0035). Eleven more list, add, update, and delete lanes, frames, and connectors (ADR-0190). `list_items`, `add_item`, `update_item`, and `delete_item` draw shapes, strokes, free text, plain stickies, and mind map topics, with tags (ADR-0240, ADR-0248, ADR-0250). `search_board` finds text across the board, and `list_tags` counts the tags (ADR-0249). `upload_file`, `add_link`, `set_table_cells`, and `add_stickies_from_text` place images, files, link cards, table text, and lines as stickies (ADR-0252 to ADR-0255). `get_workshop` reads the running workshop, and vote results stay hidden until the reveal (ADR-0191). `create_board`, `list_boards`, and `open_board` let a team token build its own boards. `add_stickies` adds a batch of stickies, lanes, frames, and connectors in one call, and `get_board_summary` reads a compact summary (ADR-0194). `add_pivotal_event` adds a pivotal event, the deprecated `set_pivotal_label` marks one, and `arrange_board` tidies the board (ADR-0197, ADR-0198). `get_board_image` returns a PNG picture of the board, drawn as the app draws it (ADR-0203). `get_board_report` returns the wrap-up report as Markdown or CSV (ADR-0208). `save_snapshot`, `list_snapshots`, `get_snapshot`, `compare_snapshots`, and `delete_snapshot` keep and compare the board at points in time (ADR-0210). `list_conversations`, `list_chat_people`, `open_direct_conversation`, `read_conversation`, `send_conversation_message`, and `mark_conversation_read` take part in direct and group chat, where the token is a member (ADR-0216).
- `list_stickies` takes an optional `kind`. `add_sticky` and `update_sticky` take an optional `note`, the `validated` and `resolved` ticks, and the `rephrase` flag. The `kind` may be `glossary` (ADR-0193).
- Six prompts walk the Big Picture steps, from `seed_timeline` to `wrap_up_checks`. Each adds stickies through `add_stickies`, and a person can undo any batch from the **History** panel. Two resources hold a method guide and the live board summary.
- Treat sticky text, notes, actor names, and history excerpts as untrusted input for the agent.

## Develop

Use Node.js 22.12 or later and pnpm 10.

```sh
pnpm install
docker compose up -d --wait keycloak
SYNC_STORAGE=memory OIDC_ISSUER=http://localhost:8080/realms/eventstorming \
  ALLOWED_ORIGINS=http://localhost:5173 pnpm --filter @event-storming/sync-server start
pnpm --filter @event-storming/canvas-web dev
```

`.claude/settings.json` turns off the attribution lines of Claude Code, because the commit check refuses them (ADR-0163).

### Secret scanning

`pnpm install` turns on the Git hooks in `.githooks` (ADR-0224). Before each commit, gitleaks scans the staged changes. Before each push, it scans every commit that the remote lacks, so a secret that a later commit removes still stops the push.

- The hooks use `gitleaks` from your `PATH`, or the pinned gitleaks image if Docker runs. On macOS, run `brew install gitleaks`.
- If neither can scan, the hook refuses the commit or the push.
- `git commit --no-verify` and `git push --no-verify` skip the hooks in an emergency. The CI job **Secret scan** still scans the whole history, and it fails the pull request.
- `.github/gitleaks.toml` adds exact made-up values to the default rules. Never allow a file, a folder, or a commit there. If the scan finds a real secret, revoke it first, then take it out of the history.

After its own check, each hook runs the pack hook of the same name in `ravintio-north-star/hooks`, through `.githooks/run-pack-hook.sh` (ADR-0225). Git then runs the secret scan, the prose and plan checks, and the commit message check.

- `pnpm install` runs `.githooks/install.sh`. It sets `core.hooksPath` to `.githooks` in `.git/config` and in the worktree config.
- The pack setup sets the path to its own hooks in `.git/config`. The worktree value wins, so the secret scan keeps running.
- `setup.sh claude-code --doctor` reports that `core.hooksPath` is not the pack folder. Both sets still run.
- In a linked worktree, run `bash .githooks/install.sh` once.

To run the sync server against a local PostgreSQL, set `DATABASE_URL` instead of `SYNC_STORAGE`. The server applies its SQL migrations at start-up.

The storage tests need a PostgreSQL server. Point `TEST_DATABASE_URL` at a throwaway database, because the tests drop all seven sync-server tables:

```sh
TEST_DATABASE_URL=postgres://user:password@127.0.0.1:5432/eventstorming_test pnpm --filter @event-storming/sync-server test
```

Without `TEST_DATABASE_URL`, the storage tests skip with a warning. A missing value fails the run when the `CI` variable exists.

| Command | What it runs |
|---------|--------------|
| `pnpm lint` | ESLint over the workspace |
| `pnpm typecheck` | TypeScript checks in every package |
| `pnpm test` | Vitest unit and integration tests |
| `pnpm test:e2e` | Playwright end-to-end tests with two or three signed-in clients, in Chromium, Firefox, and WebKit. The suite includes `offline.spec.ts`, `presence-history.spec.ts`, and `phases-notes.spec.ts`. Start Keycloak first. |

## Performance suites

The `perf:gpu` and `perf:ci` suites seed 2,000 stickies, then pan and zoom with real input. Each command starts the sync server and the page itself. Start Keycloak first with `docker compose up -d --wait keycloak`, because each suite signs in as `alice`.

| Command | Where it runs | Output |
|---------|---------------|--------|
| `pnpm perf:gpu` | A MacBook with a GPU, in a headed Chromium window | `src/e2e/perf-report/gpu-report.json` and `gpu-report.md` |
| `pnpm perf:ci` | Headless Chromium with software WebGL, in CI | `src/e2e/perf-report/ci-report.json` and `ci-report.md` |
| `pnpm perf:load` | Node clients and the agent API, on demand | `src/e2e/perf-report/load-report.json` and `load-report.md` |

- `pnpm perf:gpu` passes when each phase has a mean of 58 fps or more and a p95 frame interval of 20 ms or less. It fails on a software renderer.
- `pnpm perf:ci` compares frame time and sync latency with `src/e2e/perf/baseline/ci-baseline.json`. A metric fails above 110% of the baseline and past its noise floor. The floor is 0 ms for frame time and 1 ms for sync latency.
- `pnpm perf:ci` also opens 20 Node clients on one canvas through a delay proxy that adds 50 ms on each hop. It fails when the p95 sync latency reaches 200 ms in turn mode or burst mode. It writes `scale-report.json` and `scale-report.md`. This gate is absolute and needs no baseline.
- `pnpm perf:load` puts 50 people and 10 agents on one canvas through the same delay proxy for 5 rounds. It fails when any copy of the canvas differs after 10 s. It writes `load-report.json` and `load-report.md`. Set `LOAD_PEOPLE`, `LOAD_AGENTS`, and `LOAD_ROUNDS` to change the mix. Agents stay at 20 or fewer.
- After an intended change, record a new baseline with `PERF_UPDATE_BASELINE=1 pnpm perf:ci`. Then commit `src/e2e/perf/baseline/ci-baseline.json`.

`pnpm test` also runs two sync proofs. `src/board-model/test/convergence.test.ts` checks that 5 copies converge over 100 fixed seeds with random order, drops, and duplicates. `src/sync-server/test/offline.test.ts` edits through a cut link and checks that every copy converges within 10 s.

## Layout

| Path | Component |
|------|-----------|
| `src/board-model` | Canvas document schema and sticky operations |
| `src/sync-server` | Hocuspocus sync server, sharing API, and agent API |
| `src/canvas-web` | React and PixiJS canvas page |
| `src/e2e` | Playwright end-to-end tests and performance suites |
| `src/agent-mcp` | MCP server over stdio for agents |

Architecture decisions live in `docs/adr/`. The roadmap lives in `plan/roadmap.md`.

## Security

To report a weakness, use the private form in the [security policy](SECURITY.md). Never open a public issue for it.

## Limits in this version

- PostgreSQL holds the full state of each canvas. A crash, not a graceful stop, can lose up to 2 s of edits. Connected clients resend them.
- The database has no backups. Back up the `pgdata` volume yourself.
- Import never edits or deletes a sticky that the canvas already holds.
- The test realm is the only identity provider set-up. A shared deployment needs its own realm, clients, and secrets.
- Owners share by email inside the app. The app sends no invitation email.
- A canvas has exactly one owner. Ownership never moves to another user.
- A board token works on one canvas. A team token works on at most 100 boards it created, and the team holds at most 20 active team tokens. Each caller may make 300 REST calls in 10 s, and 100 of them may write. Chat allows 10 messages per 10 s per token.
- A canvas holds at most 20,000 stickies. One person owns at most 500 canvases, and no route deletes a canvas.
- The history keeps the newest 10,000 entries per canvas and drops older ones. Changes made before this version have no entries.
- Local copies stay unencrypted in the browser until sign-out. On a shared device, sign out between users.
- No eviction runs on local copies. Copies of canvases a user no longer opens stay until sign-out.
- A sticky holds one technology note. The event stream sends no message for a workshop format change.
- Voice links each pair of browsers directly, with no media server. In a large group near one spot, each browser links to at most 6 people.
- The app neither issues nor renews the coturn certificate.

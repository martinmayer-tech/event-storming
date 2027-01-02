---
title: "North Star"
status: "active"
speed: "fast"
---
# North Star

> The human writes this file. A few loose lines are enough. The agent plans, builds, and merges features towards it without a human gate. The agent stops only for a real risk or a north-star conflict.

## Goal

Build an infinite canvas web application for real-time interaction between multiple users simultaneously. Collaborators can be human and/or digital agents. Each canvas is for the creation of a event-stormed map of a system. The map documents the way it works, the underlying technology and the pain points. Follow the guidance available at https://www.eventstorming.com/

Next goal, set by the human on 2026-12-10: clear the full open backlog in `plan/backlog/`. That covers 0000015 (same-runner frame-time gate), 0000018 (bounded history writes), and 0000019 (sticky body cap for escaped JSON).

Third goal, set by the human on 2026-12-11: clear the full open backlog again. That covers 0000021 (branch reset push), 0000022 (Performance gate time), 0000023 (MCP server token renewal), 0000024 (proximity text chat), and 0000025 (proximity voice). The proximity features come from the human's proximity chat whiteboard experiment.

Fourth goal, set by the human on 2026-12-11: add an interactive tutorial inside the app. The tutorial teaches people how to run an EventStorming session on the board, following eventstorming.com. It also teaches the collaboration features: sharing, presence, history, proximity chat, and proximity voice. People learn by doing each step on a real canvas.

Fifth goal, set by the human on 2026-12-12: deliver a roadmap of the candidates from the fourth goal report. The roadmap holds four rows:
- A voice step that completes when a second person hears the learner.
- Tutorial actions that survive a reload.
- Tutorial progress that follows the person across browsers.
- A production setup for the coturn voice relay.

Sixth goal, set by the human on 2026-12-12: make continual improvement. Keep looking for fixes and improvements to make the app better.

Seventh goal, set by the human on 2026-12-12: test everything and explore edge cases for bugs. Loop until it's perfect.

Eighth goal, set by the human on 2026-12-15: close the gaps from the seventh goal review.
- Load-test many people and agents on one canvas.
- Run an independent code review across `src/` and fix its findings.
- Prepare usability testing with real facilitators.
- Rate-limit tutorial progress writes per person.
- Automate coturn certificate renewal.
- Fix the coturn "Unknown argument" start error.
- Check the browser coverage of the Playwright suite.
- Check the `agent-mcp` start test timing.

Ninth goal, set by the human on 2026-12-17: close the gaps left by the eighth goal.
- Finish the independent code review over the areas it did not reach. These are `events.ts`, `presence.ts`, voice message parsing in `index.ts`, and the agent-mcp tool files. They also cover the canvas-web panels `HistoryPanel`, `TutorialPanel`, `VoicePanel`, and `PainPointsPanel`. Fix each confirmed finding.
- Make the clean-clone baseline install dependencies before it runs the suite.
- Check the backlog id counter against the ids already in use, so a reserve never returns a spent id.

Tenth goal, set by the human on 2026-12-19: fix the nine findings of the security scan. The backlog entries 0000133 to 0000141 hold them.

Eleventh goal, set by the human on 2026-12-20: fix the open items of the tenth goal. The backlog entries 0000142 to 0000147 hold them. The human made three choices:
- The repository stays public and takes private security reports.
- The ban on AI attribution and session links stays.
- A rehearsal on one machine stands in for a public deployment.

Twelfth goal, set by the human on 2026-12-20: build the files that run the app on one small Linux server. Keycloak is the sign-in service. Terraform creates the server on AWS, in London. The human owns the account and the domain, and runs each command that costs money.

Thirteenth goal, set by the human on 2026-12-20: run the app in earnest for a few people on one OVHcloud server in the UK. Copy encrypted backups to Azure Storage, with the process that the human already runs for VictoriaLogs. Tell a person when the app or its backups stop. The human owns each account and runs each command that costs money.

Fourteenth goal, set by the human on 2026-12-25: add an admin centre, so that Owners control the team. Keycloak holds the people and their team roles.

Fifteenth goal, set by the human on 2026-12-26: the team page treats a new person's email as an invitation. Keycloak is an underlying technology that people never see named. The emails Keycloak sends read as invitations, so spam filters trust them.

Sixteenth goal, set by the human on 2026-12-26: tighten the team rules. A person manages only lower roles, and an Owner manages no other Owner without support. Only a confirmed Owner or Admin inherits boards, and nobody asks about boards a person doesn't have. A removed account can't come back except through a new invitation. An Owner's removal or role change goes to support with reasons, and an Owner's email change can be blocked from the old address.

Seventeenth goal, set by the human on 2026-12-27: move around the board as in Miro. A drag with the right mouse button pans the board, even over a sticky. The aggregate stands out from the actor as a teal octagon.
- A team has Owners, Admins, and Members. Owners add, update, and remove anyone, including Admins and other Owners. Admins add, update, and remove Members only.
- The team keeps at least one Owner, and can have several.
- Anyone can create boards, and gives other people edit or view access. People with edit access can also invite others as editor or viewer.
- Team roles give no access to the boards of current people.
- Removing a person disables their Keycloak account, so an Owner or Admin can restore it. The remover picks an inheritor, any remaining person, who becomes owner of the removed person's boards.
- A person added in the admin centre gets an email from Keycloak to set their password.

Eighteenth goal, set by the human on 2026-12-27: build the new app UI that the human approved in Claude Design. The app should look and work like Miro or FigJam, with every current feature kept. The design handoff, `plan/design/ui-handoff.md`, holds the decisions, tokens, and screens. The prototype artboards sit beside it in `plan/design/prototype/`.
- The board fills the window. A floating top bar, tool rail, panel dock, and zoom control sit over it. Side panels slide in and leave the board usable.
- People create stickies by dragging a kind from the rail or by a double-click, and edit them in place. Tab, Shift+Tab, and Enter create the next sticky.
- An empty board shows how to start, a home page lists the canvases a person can open, and a page shows their account.
- The share dialog, team page, and user menu follow the design.
- The sign-in pages use a theme that matches the app, with Keycloak never named.
- Every sticky shape has the same thin outline and a drop shadow down and to the right. Pan and zoom still hold 60 frames per second with 2,000 stickies.

Nineteenth goal, set by the human on 2026-12-27: a facilitator runs a full Big Picture workshop on the board. The workshop follows the book "Introducing EventStorming". It runs from a seeded timeline to a vote and a wrap-up. The book stays outside the repository, in the ignored `reference/` folder. The aggregate keeps its teal octagon.
- Hotspots turn purple. Opportunity and value stickies join Big Picture, and the pain points panel lists problems and opportunities together.
- A person selects many stickies at once and moves, deletes, duplicates, or changes them as a group.
- A person marks a domain event as pivotal. The event grows, and a named line crosses the board.
- Swimlanes, free labels, and frames give the timeline structure. A frame moves its contents with it.
- A facilitator runs an arrow vote. Each person gets two votes, and the votes stay hidden until the facilitator reveals them.
- The tutorial follows the book's order, from seeded milestones to the vote and the wrap-up checks.
- A facilitator has a shared timer, a strip of the workshop steps, and a "follow me" view. They can hold hotspots back until the problems step.
- A new board can start from a template with seeded milestones and frames.
- The walk-through ticks off each event the group checks. Hotspots show as open or resolved, with a count of the open ones.
- Each person has a colour on their stickies, and people pin their avatar to the items they care about.
- Glossary stickies, a "rephrase this" flag, connectors between stickies, and a wrap-up checklist complete the notation.
- An LLM session helps fill a board through the MCP server. It adds many stickies at once in timeline order and builds lanes, frames, and pivotal events. It follows the book's steps through prompts, and a person reviews what it adds.

Twentieth goal, set by the human on 2026-12-30: clear the full open backlog. That covers 0000192 (MCP gaps from bundle 7), 0000194 (board image export), and 0000197 (board images for agents). It also covers 0000195 (PDF poster), 0000196 (wrap-up report), 0000198 (board snapshots), and 0000152 (a canvas UI as smooth as Miro). The human can't deploy yet, so every check runs locally or in CI. Later on 2026-12-30, the human added 0000201 (agent token status, renewal, and rotation) as bundle 6. Between bundles 2 and 3, the human added the fix 0000202 (pivotal event columns). After it, the human added 0000203 (sticky look fixes), then 0000204 (emoji reactions on stickies) and 0000205 (workshop formats that guide the work). After bundle 3, the human added 0000206 (live cursors, edit outlines, and sticky locks). Later on 2026-12-30, the human added 0000207: voice and chat move to the proximity service of `martinmayer-tech/proximity-voice-service`, and the old voice and chat go. Then the human added 0000208: each daily backup proves that it restores, so the board loses at most 24 hours of changes. After the goal report, the human added the fix 0000209. The server realm gets the backend's proximity client, every CI job gets a time limit, and CI caches the proximity image. Then the human added the fix 0000210. An update from an older settings file runs with no Compose warning, and CI builds the proximity image once per run. Then the human added 0000211: an owner renames an agent token, and a long agent name stays inside its sticky. After that came the fixes 0000212 and 0000213. Chat says what Voice says while the proximity service is missing, and every page shows the product version. Then the human added 0000214: people chat and talk with one person or a fixed group, as well as nearby.

Twenty-first goal, set by the human on 2026-12-30 to start after the twentieth goal: make the live server safe to run.
- An update runs with a rollback. If the new version fails its checks, the server goes back to the version it ran before.
- A new server rebuilds from the settings file and the newest backup within a time target.
- Backups run more often than daily.

On 2027-01-01 the human added 0000228 to the twenty-first goal. A board invite from the Share panel sends an email. If the person has no account, the invite creates one through the Team page path, and the email sets a password and opens the board. The panel says whether the email went out.

Later on 2027-01-01 the human added 0000229 to the twenty-first goal. The invite page shows the account email filled in. The human said: "We allow many domains so this won't scale. We need people to pick a unique username." People still sign in with their email, and the username shows only on the Team page.

On 2027-01-01 the human added 0000230 to the twenty-first goal. On the live server at 0.63.0 the human said: "2 finger drag on mobile doesn't move around the board". Two fingers on a touch screen pan and zoom the board.

Twenty-second goal, set by the human on 2027-01-02: "fix all backlog entries and improve towards Miro and Figjam feature set. be ambitious."
- Clear the open backlog first:
  - 0000231: a touch device shares the centre of its view as its cursor.
  - 0000232: one name per person across the board. The human said: "suggest usernames across the board". The username is the name people see everywhere: the people list, voice icons, chat, history, and mentions.
- Then close the gap with Miro and FigJam, so a team can run any workshop on this board, not only EventStorming. The agent picks and orders the features, and aims wide. The areas are:
  - **Drawing and shapes:** a pen, a highlighter, and an eraser. A shape library with text inside shapes. Connectors that route around items, with elbows, curves, and labels.
  - **Text and content:** rich text with bold, lists, and links. Pasted images and files, link previews, tables, and a text paste that turns lines into stickies.
  - **Layout:** snapping, alignment guides, distribute and tidy, a minimap, zoom to fit, and auto-layout for a mind map.
  - **Working together:** comment threads with mentions, resolve, and notifications. Cursor chat, stamps, and "bring everyone to me". A private mode, and a view-only public link.
  - **Facilitation:** present frames as slides. A template gallery, search across the board, and tags.
  - **Moving work in and out:** SVG and CSV export, CSV import to stickies, and copy and paste between boards.
  - **AI help:** the agent clusters stickies by theme, summarises a board, and turns notes into stickies, through the MCP server and the agent API.
- Each feature keeps working on a phone, in every supported browser, and for agents through the MCP server. EventStorming notation and workshop flows stay first class.

## Next goals

None.

## Limits

- Do not end the turn while a `planned` or `active` roadmap row remains.
- Use this stack. Raise a north-star conflict before you swap any part of it.
  - **Language:** TypeScript across the frontend, server and agent API.
  - **Frontend:** React with Vite.
  - **Canvas:** PixiJS (WebGL) or Konva. Record the choice in an ADR.
  - **Sync:** Yjs as the CRDT.
  - **Sync server:** Hocuspocus on Node.js.
  - **Voice and chat:** the proximity service of `martinmayer-tech/proximity-voice-service`, through its SDK, built from a pinned commit. coturn stays as the relay for strict networks.
  - **Storage:** PostgreSQL.
  - **Auth:** OpenID Connect for humans. Scoped, revocable tokens for agents.
  - **Agent API:** REST and WebSocket, plus an MCP server for agents.
  - **Test identity provider:** Keycloak in Docker Compose. Tests never call a real identity provider.
  - **Tests:** Vitest for unit and integration tests. Playwright for end-to-end tests.
  - **Run and CI:** Docker Compose for local runs. GitHub Actions for CI.
- In a cloud session, Docker does not start on its own. Run `docker info` first. If it fails, start `dockerd` in the background, then retry.
- Do not use tldraw or other whiteboard SDKs with restrictive production licences.
- Every dependency, the proximity SDK included, needs a licence that allows use in a public repository.
- Lose at most 1 hour of board changes, and at most 75 minutes after a disk loss (ADR-0228).
- If the proximity service is down, everything except voice and chat still works.

## Quality bar

A feature counts as done only when every point below holds for it.

- **Tests:** Unit tests cover domain logic. Integration tests cover the sync server and the agent API. Playwright end-to-end tests run at least two clients on one canvas.
- **Real-time sync:** Concurrent edits converge with no lost or duplicated stickies. Use a proven CRDT or OT approach. Tests prove convergence under reordering, delay and reconnect.
- **Latency:** A change reaches other clients within 200 ms at the 95th percentile. The test injects 50 ms of simulated network delay per hop.
- **Offline:** A client that drops its connection keeps editing. It merges its changes cleanly on reconnect.
- **Canvas performance:** Pan and zoom hold 60 frames per second with 2,000 elements on a MacBook. An automated Playwright suite measures this with real GPU rendering. The suite runs on a MacBook with one command and writes a report.
- **Performance in the cloud:** A headless performance test runs in CI with software rendering. It fails when frame time or sync latency regresses more than 10% from the stored baseline.
- **Scale:** One canvas supports at least 20 concurrent collaborators, humans and agents mixed.
- **Agent parity:** Agents use a documented, versioned API. Agents can do everything a human can on a canvas. Agent actions show as agent-authored in the presence list and history.
- **EventStorming fidelity:** The sticky types, colours and phases follow eventstorming.com guidance. This covers domain events, commands, actors, policies, read models, external systems, aggregates and hotspots. Pain points use hotspots. Technology notes attach to elements.
- **Security:** Every canvas needs authentication and per-canvas access control. Agents get scoped, revocable tokens. The server validates all input. No known high or critical dependency vulnerabilities ship.
- **Accessibility:** Automated axe-core checks in Playwright report zero serious or critical WCAG 2.2 AA issues. Playwright keyboard tests cover every canvas action. Colour is never the only cue for a sticky type.
- **Persistence:** Canvases survive a server restart with no data loss. Each canvas exports to and imports from JSON.
- **Docs:** The README explains how to run the app locally with one command. The agent API has a reference page. Each architecture decision has an ADR.
- **Build:** CI runs lint, type checks and all tests on every pull request. The main branch stays green.

## Status

`status` in the front matter takes `active` or `achieved`. The agent sets `achieved` when the roadmap holds no planned feature. Set it back to `active`, and extend the goal, to restart the loop.

`speed` takes `standard` or `fast`. A missing or unknown value counts as `standard`.

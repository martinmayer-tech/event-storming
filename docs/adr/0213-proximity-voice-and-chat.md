---
title: "ADR 0213: Voice and chat through the proximity service"
summary: "Voice and chat move to the proximity service of martinmayer-tech/proximity-chat-whiteboard, through its SDK and a ticket route of the sync server. The old browser-to-browser voice goes."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0213 - Voice and chat through the proximity service

**Decided by:** human and agent. The human set the goal on 2026-12-30: replace voice and chat with the proximity service, and remove the old code. The human chose the MIT licence for the SDK, the north-star limits, and an install that stays with the human. The agent chose the design below.
**Date:** 2026-12-30

## Context

Voice linked each browser directly to at most six others, and the sync server relayed the signals (ADR-0036). Chat lived in the memory of the sync server (ADR-0035). The proximity service of `martinmayer-tech/proximity-chat-whiteboard` carries positional voice through LiveKit, and text in the same space. Its SDK joins a space from a page with a few calls. It admits a person with a one-time ticket from the app's backend.

## Decision

### The SDK and the service

- The proximity repository now carries the MIT licence, and the SDK's manifest says `MIT`. Its pull request #117 also stops the service from showing a name that holds `@`. Event Storming pins its merge commit, `3bfbffcfbb76d905949a213ae21e71358d3efcb5`.
- The packed SDK lives in `vendor/proximity-client-{version}.tgz`. Its version equals the version of the service. `canvas-web` installs it from there, and both Dockerfiles copy `vendor/` before the install, because they share one lockfile.
- The proximity repository publishes no image. Docker Compose builds `proximity-server` from a Git URL at a pinned commit, for local runs and for CI. The commit and the file in `vendor/` change together.

### Tickets and access

- The sync server takes five settings: `PROXIMITY_PUBLIC_URL`, `PROXIMITY_URL`, `PROXIMITY_TOKEN_URL`, `PROXIMITY_CLIENT_ID`, and `PROXIMITY_CLIENT_SECRET`. It needs all or none. A partial set stops the start, and the log names the missing variable and never the secret.
- `POST /api/v1/canvases/{canvasId}/proximity/ticket` gives a person a ticket. It runs the same access check as every canvas route. Viewers get a ticket, and agent tokens get 403 `forbidden`.
- The person's id comes from the subject of the checked token, never from the request. The route checks access again after the ticket comes, so a removal that ran meanwhile wins.
- Without the settings, or while the service is down, the route answers 503 `proximity-unavailable`. The page then says that voice is unavailable, and every other feature works.
- The space of a canvas is `canvas:` and the canvas id. A canvas id may start with a hyphen, and a space name may not.
- The sync server asks Keycloak for a backend token with client credentials, and shares one token between calls until 30 seconds before it ends.

### Lost access

- The server hears each `closeConnections` call. On `access-lost` for a person, it asks the service to remove that person from the space. A `role-changed` call does nothing, because a viewer keeps voice and chat.
- A failed removal tries again after 1 second, then doubles the wait up to 30 seconds. It stops when it works, or when the person has access again.

### Names

The service shows the `name` claim, then `preferred_username`. A person with no name who signs in with an email would show that email to everyone in the space. Event Storming never shows an email as a name (ADR-0023). The service now skips any name that holds `@`, and falls back to the subject.

Event Storming shows each person in the **Voice** panel by the name of its presence list, when it knows one. The panel then agrees with the rest of the page.

### Voice

- The page joins one space per canvas for voice and chat, once it has access. It sends the view centre every 250 ms while the view moves.
- The service picks the nearest 20 voices within 1,000 canvas units, fades each with distance, and ends it past 1,200 units. The old limits were 6 links and 50 people per canvas.
- The tutorial voice step completes once this browser plays the voice of another person nearby. The old check read WebRTC stats to learn that someone heard the learner, and the SDK hides those links.
- If the ticket route answers 503, or the SDK can't reach the service, the panel says that voice is unavailable and turns **Join voice** off. The page tries again after 5 seconds, doubling the wait to a minute. A 401, 403, or 404 ends the tries.
- The old voice code goes. That covers the roster and signalling of the sync server, the ICE route, and `TURN_URLS`. It also covers the WebRTC peer manager and the voice types of `board-model`.
- coturn, `coturn-cert-reload`, `turn-cert`, the `turn` host, and `TURN_SECRET` stay. The proximity service hands coturn names to browsers on strict networks.

### Chat

- The page sends and reads chat through the SDK, in the space it shares with voice. The **Chat** panel shows the messages within 1,000 canvas units of the view centre, as before. It sends from the view centre, clamped to 1e9, the reach of the service.
- The SDK keeps the messages of the space, and a rejoin brings those it missed. The panel's own catch-up and restart checks go (ADR-0070, ADR-0076, ADR-0096).
- The service holds chat in memory only. A restart of the service clears chat, and a restart of the sync server keeps it. The MCP `read_chat` description says so.
- If the service is down, the panel says that chat is unavailable and turns **Send** off. The rest of the page works.
- Agents keep `GET` and `POST /api/v1/canvases/{canvasId}/chat`, and the MCP tools `send_chat` and `read_chat`, with the same bodies. The sync server passes them to the service's message routes with the backend token.
- Agents read with a number, `seq`, and the service names messages by id. The sync server numbers each new id in memory, from one counter for all canvases, so `cursor` never goes back while it runs (ADR-0054, ADR-0132).
- Before it numbers an agent's post, the sync server reads the space and numbers the messages it has not seen. People send from the page, so a read then lists the post after their earlier messages. If that read fails, the post still goes out.
- A read takes the latest 200 messages of the space, and drops the numbers of ids that the service no longer lists. A canvas idle for 24 hours drops its numbers. A canvas keeps at most 400.
- A restart of the sync server numbers the kept messages again from 1. An `after` above every number counts as 0, as before, so the reader reads them all again.
- The service takes posts from agents only. A person's token gets 403 `forbidden` from `POST /chat`, because people send from the page.
- The limits match the service at the pinned commit: 200 messages, 24 hours, 500 characters, and 10 messages in 10 seconds. The app list overrides none of them.
- The send limit now counts per sender across all canvases, where it counted per canvas. This changes only team tokens, which reach more than one board.
- Without the service, or while it is down, both chat routes answer 503 `proximity-unavailable`.
- The old store `src/sync-server/src/chat.ts`, the chat push, and `chatApi.ts` of `canvas-web` go.

### The server

- The proximity service runs as a project of its own on the server, joined to the network of Event Storming. Its guide lives in the proximity repository, and `deploy/server/README.md` says how to turn it on.
- The server files take the five edits that the proximity guide names. Caddy serves `chat` and `media`, the network has the fixed subnet `172.30.90.0/24`, and coturn may relay to LiveKit at `172.30.90.250` over UDP only.
- The sync server derives four of its five settings from `PROXIMITY_CLIENT_SECRET`. An empty secret leaves all five empty, so a server without the service starts and voice shows as unavailable.
- The production Compose file removes the local `livekit` and `proximity-server` services, as it removes the test Keycloak.
- `pnpm rehearse` no longer runs voice, because the proximity repository rehearses audio through this relay. It still proves that coturn answers over TLS and refuses a private address.

### The test realm

The test realm gives `canvas-web` tokens the audience `proximity-chat`, and holds the confidential client `event-storming-backend` with a known test secret.

## Alternatives

- A plain canvas id as the space name would read better in the service's logs. A canvas id that starts with a hyphen would then fail to join.
- A page that reads the service's address from a build setting would skip one field in the ticket answer. The address would then live in two places, and a change would need a new build.
- An npm package or a Git dependency would skip the file in `vendor/`. The proximity SDK has no registry, and package managers build a workspace package from Git poorly.

## Consequences

- A person who loses access to a canvas loses its voice and chat within seconds, even while the service recovers from an outage.
- A server without the proximity settings starts, and voice shows as unavailable.
- Voice needs one more service and two more host names. Install day stays with the human.
- Voice through the proximity service has no browser test across coturn in this repository.
- An update of the SDK means a new file in `vendor/`, a new pinned commit, and a new lockfile.
- Chat survives a restart of the sync server, and a restart of the service clears it.
- Each agent chat call is one call of the backend client, and the service allows each backend 600 calls a minute. Many agents that read chat often could reach that cap.

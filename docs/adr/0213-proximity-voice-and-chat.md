---
title: "ADR 0213: Voice and chat through the proximity service"
summary: "Voice and chat move to the proximity service of martinmayer-tech/proximity-voice-service, through its SDK and a ticket route of the sync server. The old browser-to-browser voice goes."
status: "partly superseded"
component: "sync-server"
version: "0.1.0"
---
# ADR-0213 - Voice and chat through the proximity service

**Decided by:** human and agent. The human set the goal on 2026-12-30: replace voice and chat with the proximity service, and remove the old code. The human chose the MIT licence for the SDK, the north-star limits, and an install that stays with the human. The agent chose the design below.
**Date:** 2026-12-30

**Status note:** ADR-0220 supersedes the rule that the pin is the only version of the live service. The live service updates on its own schedule, and the guide checks that its contract lies in the range of `proximity.contract.json`. The pin still chooses the service of local runs. ADR-0221 supersedes the single pinned service in CI and the hand-made SDK update. CI tests both ends of the range, and a daily workflow bumps the SDK. The rest of this decision stands.

On 2026-12-31 the proximity repository took the name `proximity-voice-service`. The old address redirects, and this record uses the new one.

## Context

Voice linked each browser directly to at most six others, and the sync server relayed the signals (ADR-0036). Chat lived in the memory of the sync server (ADR-0035). The proximity service of `martinmayer-tech/proximity-voice-service` carries positional voice through LiveKit, and text in the same space. Its SDK joins a space from a page with a few calls. It admits a person with a one-time ticket from the app's backend.

## Decision

### The SDK and the service

- The proximity repository now carries the MIT licence, and the SDK's manifest says `MIT`. Its pull request #117 also stops the service from showing a name that holds `@`. Event Storming first pinned its merge commit, `3bfbffcfbb76d905949a213ae21e71358d3efcb5`. Fix 0000209 moved the pin to `46b31dd2c66ea839d3e24fa2c01da482e8df136e`, version 0.88.1, before install day. Only guides and the version changed between the two, so the SDK file differs in its version field only.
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
- The limits match the service at the pinned commit: 500 characters, and 10 messages in 10 seconds. A space keeps at most 200 messages for at most 24 hours. These are upper limits, because a restart clears them and a memory cap of 8 MiB can drop old ones sooner. The app list overrides none of them.
- The send limit now counts per person or agent across the whole app, where it counted per canvas. This changes only team tokens, which reach more than one board.
- A 400 from the service covers a bad agent, position, or space. A 429 can also mean that the app holds 1,000 occupied spaces.
- The service hides a name with `@` for people only, and shows an agent's name as the app sends it. The sync server sends "Agent" for an agent name that holds `@` (0000209).
- Without the service, or while it is down, both chat routes answer 503 `proximity-unavailable`.
- The old store `src/sync-server/src/chat.ts`, the chat push, and `chatApi.ts` of `canvas-web` go.

### The server

- The proximity service runs as a project of its own on the server, joined to the network of Event Storming. Its guide lives in the proximity repository, and `deploy/server/README.md` says how to turn it on.
- The server files take the five edits that the proximity guide names. Caddy serves `chat` and `media`, the network has the fixed subnet `172.30.90.0/24`, and coturn may relay to LiveKit at `172.30.90.250` over UDP only.
- The sync server derives four of its five settings from `PROXIMITY_PUBLIC_URL` and `PROXIMITY_CLIENT_SECRET`. If either is empty, all five stay empty, so a server without the service starts and voice and chat show as unavailable (0000209).
- The production Compose file removes the local `livekit` and `proximity-server` services, as it removes the test Keycloak.
- `pnpm rehearse` no longer runs voice, because the proximity repository rehearses audio through this relay. It still proves that coturn answers over TLS and refuses a private address.

### The test realm

The test realm gives `canvas-web` tokens the audience `proximity-chat`, and holds the confidential client `event-storming-backend` with a known test secret.

### Follow-up fixes (0000209)

The human found gaps after the goal report. The proximity repository's own session reviewed the fixes.

#### Who owns the realm

[ADR-0107 of proximity-voice-service](https://github.com/martinmayer-tech/proximity-voice-service/tree/46b31dd2c66ea839d3e24fa2c01da482e8df136e/docs/adr) gives the app every change to its own stack. This is Event Storming's side of that split:

- The app owns both realm parts: the `proximity-chat` audience on `canvas-web`, and the confidential client `event-storming-backend`. The client has a service account, the same mapper, `fullScopeAllowed: false`, and no role.
- The server realm file holds both parts, with the secret `${PROXIMITY_CLIENT_SECRET}`. Keycloak reads it on the first start of a new server.
- `deploy/server/proximity-setup.sh` adds both parts to a running realm, and runs again safely. A client that exists keeps its secret, because the proximity repository's `setup-keycloak.sh` may have made it. The script then checks the settings against that secret. With no secret in the settings, it writes the client's. If the two differ, it changes neither secret and says which one to keep. It never prints a secret.
- `setup.sh` writes the secret and leaves `PROXIMITY_PUBLIC_URL` empty. That address is then the switch that turns voice and chat on, after the service runs.
- The proximity repository owns the service, LiveKit, and their Compose files. `deploy/server/README.md` holds the whole install for this app, with the outage order, the checks, and the undo.

#### Versions

- The pin in `docker-compose.yml` is the only version of the service. The guide checks out that commit in `/srv/proximity`, and updates the service before the app.
- `PROXIMITY_CONTEXT` replaces the pinned build context. The proximity repository's CI uses it to build its own change and run `proximity-full-path.spec.ts`.
- CI keeps the built image under a key from the pinned commit, so a hit pulls nothing from `public.ecr.aws`. A set `PROXIMITY_CONTEXT` skips the cache.

#### Caps

- A space holds 100 people by default (`maxPeople`), and voice 50 (`maxVoice`). The service's `apps.json` can raise either to 1,000. Each open tab takes one place.
- One person holds at most 10 connections, across all spaces of the app. The service fixes this in its code.
- `space-full` and `too-many-connections` end a visit. A first join rejects with the code. On a rejoin, the SDK closes the space first, and the page reads the code from the `error` event. The Voice and Chat panels then say "This board's voice and chat are full" or "You have too many tabs open". The page tries again later.
- `voice-full` rejects `joinVoice` and `unmute`, and the person stays in the space. The Voice panel says "Voice is full. Chat still works."
- `hearing` holds peer ids. The Voice panel lists each person once, also with two tabs, and the person's own other tab never counts as heard.

#### Other corrections

- A removal answers 204. The person's sockets and tickets end at once. The end of the audio can lag while LiveKit retries.
- The SDK calls are `move({x, y})`, `joinVoice`, and `leaveVoice`. `move` ignores a point past 1e9 without an error, so the page clamps each point first.
- With voice and chat on, the monitor call also needs a 401 from `https://chat.{DOMAIN}/api/v1/me`.
- Migration 011 runs again safely. An undo of the update to 0.57.0 restores a backup from before it, and that restore keeps its table.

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

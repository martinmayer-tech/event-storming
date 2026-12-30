# Changelog (0000207-proximity-voice-and-chat, 30 Dec 2026)

**Feature:** Voice and chat through the proximity service
**Version:** 0.57.0
**PR:** [#246](https://github.com/martinmayer-tech/event-storming/pull/246)

## What changed

- Voice and chat run in the proximity service of `martinmayer-tech/proximity-chat-whiteboard`, through its MIT SDK in `vendor/`, built from a pinned commit (ADR-0213).
- The sync server hands a person a one-time ticket into the space of the canvas. It refuses agents, and answers 503 without the service.
- The Voice panel plays the nearest 20 voices within 1,000 canvas units. The Chat panel sends and reads in the same space. Without the service, both say so, and the rest of the page works.
- A person removed from the board leaves the space, so they lose voice and chat at once.
- Agents keep the chat routes and the MCP tools `send_chat` and `read_chat`. The sync server passes them to the service. An agent's post now lists after people's earlier messages.
- `read_chat` says that a restart of the proximity service clears chat. A restart of the sync server keeps it.
- The browser-to-browser voice, the server's chat store, and their tests go. coturn stays as the relay for strict networks.
- The server files, the realm, and `deploy/server/README.md` hold the steps to turn voice on. Install day stays with the human.
- `plan/north-star.md` names the proximity service and adds three limits.

## Why

The human asked to replace voice and chat with the proximity service and to remove the old code.

## Deviations

- The north-star bullets of the proximity plan were not used. The human set the wording.
- The final pass found that an agent's post took a number before people's earlier messages. The sync server now numbers the space first.

## Validation results

- sync-server, canvas-web, agent-mcp, board-model, and e2e vitest pass, as listed in the 0000152 changelog.
- `proximity-full-path.spec.ts`, `chat.spec.ts`, `voice.spec.ts`, and `tutorial.spec.ts` passed 9 of 9 in local Chromium. A local Keycloak, LiveKit, and the proximity service ran from the pinned commit on spare ports.

## Skipped phases

None

---
title: "Requirement: REQ-001 - Presence list"
summary: "A server registry tracks the actors on each canvas and pushes them to browsers, which list them with an Agent badge."
status: "active"
version: "0.9.0"
---
# Requirement: REQ-001 - Presence list

**Feature:** 0000009-presence-history
**Source:** US-001
**Priority:** must-have

## User Story

As a collaborator, I see who works on the canvas now, with agents marked, so that I know who edits beside me.

## Functional Requirements
- Components: sync-server for the registry and the push. canvas-web for the list.
- `ConnectionContext` and the REST actor gain a `name` field, which `onAuthenticate` and the REST auth set from verified data only.
  - A person: `VerifiedToken.username` (`preferred_username`), cut to 64 characters.
  - A person with no `preferred_username`: "Person " plus the first 8 characters of the subject.
  - An agent: the token name from the agent token record.
- No name ever comes from an email or from client awareness state.
- The presence registry lives in sync-server memory, one map per canvas. Each entry reads `{ kind, id, name, lastSeenAt }`.
  - `id` holds the subject for a person and the token id for an agent, as `actorOf` gives.
  - The registry holds one entry per actor, whatever the number of its connections.
- An actor stays present while it holds a Yjs connection or an open event stream on the canvas.
- A REST call on the canvas makes its actor present for 60 s after the call.
- The actor leaves when its last connection and stream close and 60 s pass since its last REST call. Revocation closes its links, so it leaves too.
- The registry sorts persons first, then agents. Within each kind it sorts by name, then by id.
- On each presence change the server sends `{ "type": "presence", "actors": [...] }` as a stateless push to every browser of the canvas.
- A new Yjs connection gets the current push at once, after it authenticates.
- A presence change reaches a connected browser with p95 below 500 ms on a local run.
- canvas-web shows the actors in a presence list in the canvas toolbar.
  - Each item shows the display name as text.
  - An agent item adds a text "Agent" badge, so colour is not the only cue.
  - The list has an accessible name "People on this canvas".
- canvas-web ignores a stateless message of an unknown type or a bad shape.
- Test: Vitest unit tests for the registry with fake timers. Vitest integration tests in sync-server through `createSyncServer`. Vitest unit tests for the list.

## Acceptance Criteria
- [ ] AC-1: A lone person sees only their own name
  - Given a new canvas with no other actor and a person with `preferred_username` "ada"
  - When the person opens the canvas
  - Then the presence list holds 1 item, "ada", with no "Agent" badge
  - And a person with no `preferred_username` and subject `0123456789ab` shows as "Person 01234567"
  - And no push, list item, or log line holds the person's email
- [ ] AC-2: Agents join and leave with a badge
  - Given a person with the canvas open and an editor agent token named "Summariser"
  - When the agent opens an event stream on the canvas
  - Then the browser's list shows "ada" first, then "Summariser" with an "Agent" badge, with p95 below 500 ms over 50 joins
  - And two Yjs connections of one person give 1 list item
  - And when the stream closes, the agent leaves the list within 500 ms
- [ ] AC-3: A REST caller stays for 60 s
  - Given a registry with fake timers and an agent with no stream or connection
  - When the agent calls `GET .../stickies` at time 0
  - Then the agent stays in the registry at 59 s and leaves at 61 s, with a presence push at each change
  - And a second call at 30 s keeps it present until 91 s
  - And an awareness state that claims the name "Mallory" changes no list item

## Dependencies
- ADR-0019: the agent token name
- ADR-0021: `actorOf` and the `{kind, id}` actor of the event stream
- ADR-0023: presence and history design
- Hocuspocus 4.10 `broadcastStateless` and the provider's `onStateless`

## Input Validation

- [ ] Input source: `preferred_username` from the verified OIDC token, and the agent token name from the token store
- [ ] Allowed character pattern: any characters. canvas-web renders names as text, never as HTML.
- [ ] maximum length: 64 characters, the server cuts a longer `preferred_username` to 64
- [ ] Failure behaviour: an absent or empty `preferred_username` gives "Person " plus the first 8 characters of the subject
- [ ] Logging policy: logs name the canvas and the actor id. They never show an email or a token.

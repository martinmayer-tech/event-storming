---
title: "Requirement: REQ-001 - Edit through an outage"
summary: "A client keeps editing through a cut link, renews its token on reconnect, shows the link state, and merges its edits within 10 s."
status: "active"
version: "0.6.0"
---
# Requirement: REQ-001 - Edit through an outage

**Feature:** 0000006-sync-resilience
**Source:** US-001
**Priority:** must-have

## User Story

As a facilitator, I keep editing during an outage and my edits merge afterwards, so that a dropped link costs no work.

## Functional Requirements
- Components: canvas-web for renewal, reconnect, and link states. sync-server for the refusal of an expired token.
- Edits apply to the local Yjs document first. **Add sticky**, edit, move, and delete stay enabled while the link is down.
- Before each connect, canvas-web hands the provider a token that is valid for at least 30 s more. A token closer to expiry triggers oidc-client-ts silent renewal first.
- The sync server refuses an expired token at once in `onAuthenticate` with reason `invalid-token`. It no longer accepts the token within the 30 s clock tolerance and then closes it with `token-expired`.
- An `invalid-token` refusal never unmounts the canvas. canvas-web renews the token and reconnects. The page asks for a reload only when renewal itself fails.
- The provider backs off at most 5 s between attempts. It treats a link with no message for 10 s as dead.
- canvas-web reconnects at once on the browser `online` event.
- The page shows one of three link states: **Connected**, **Reconnecting**, or **Offline** with the count of unsynced changes.
- The unsynced change count is the number of local Yjs transactions since the server last acknowledged a sync. It returns to 0 after the server acknowledges. The count covers transactions made since the page loaded. Edits that a reload restores from the local copy sync on reconnect but do not count.
- After the link returns, the server holds every offline edit within 10 s.
- Merge rules follow Yjs. A delete wins over a concurrent move or edit. Different fields of one sticky merge. One field changed on both sides resolves by Yjs client id.
- Test: a Vitest integration test in sync-server cuts two Node clients from a real server through a proxy and checks the merge. Vitest unit tests cover the session module with a stubbed provider and a stubbed `UserManager`. Playwright cuts the link of one page.

## Acceptance Criteria
- [ ] AC-1: Edits made offline reach other clients after reconnect
  - Given two clients on one canvas and a cut link for one of them
  - When both sides add, edit, move, and delete stickies, and one side deletes a sticky the other side edits
  - And the link returns
  - Then every client shows the same `listStickies` output within 10 s of the link returning
  - And the canvas holds no lost or duplicated stickies
- [ ] AC-2: An expired token renews on reconnect
  - Given a client with offline edits whose access token expires during the outage
  - When the link returns
  - Then canvas-web renews the token through oidc-client-ts silent renewal before it hands the token to the provider
  - And the server refuses an expired token at once with `invalid-token`, with no `token-expired` close
  - And the canvas stays mounted and the offline edits sync
- [ ] AC-3: The page shows the link state
  - Given a signed-in user on a connected canvas
  - When the link drops and the user adds two stickies
  - Then the page shows **Offline** with 2 unsynced changes
  - And it shows **Reconnecting** while the provider retries at most 5 s apart
  - And after the browser `online` event it shows **Connected** with 0 unsynced changes

## Dependencies
- 0000001-realtime-sync: the Hocuspocus server and provider
- 0000005-human-auth: the token check (REQ-002 of that row) and oidc-client-ts silent renewal
- REQ-002 keeps the same edits across a reload

## Input Validation

- [ ] Input source: the Hocuspocus `token` field, and the refusal reason the server sends to canvas-web
- [ ] Allowed character pattern: a compact JWS with three base64url parts. canvas-web keeps only the known reasons `forbidden`, `invalid-token`, and `origin`.
- [ ] maximum length: the server refuses a token longer than 8,192 characters before any parse
- [ ] Failure behaviour: refuse the connection with reason `invalid-token`. canvas-web maps any other reason to `unknown`.
- [ ] Logging policy: the log shows the event, the reason, and the canvas id. It never shows the token.

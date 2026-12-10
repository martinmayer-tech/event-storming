---
title: "Risk Register - Agent API"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.7.0"
---
# Risk Register - Agent API

**Feature:** 0000007-agent-api
**Version:** 0.7.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Owner unit | Status |
|----|----------|------------|------------|--------|-----------|------------|--------|
| R-001 | security | An agent token leaks, through a log, a screenshot, or an agent's own config, and a stranger edits the canvas | medium | high | The server stores only the SHA-256 hash and shows the secret once. Logs carry the token id, never the secret. The owner revokes a token, which closes its connections within 1 s. Tokens expire after 90 days by default. | U2, U4 | open |
| R-002 | security | A token check that compares secrets in variable time leaks the hash byte by byte | low | high | The server looks up the SHA-256 digest and confirms it with `timingSafeEqual`. A unit test covers a near-miss secret. | U2 | open |
| R-003 | security | An agent token reaches the owner routes and issues more tokens for itself | low | high | Token routes accept OIDC tokens only and answer 403 `human-only` to an agent token. A test covers it. | U4 | open |
| R-004 | security | A forged client or agent writes a sticky that breaks the schema, such as 600 characters of text or a non-finite x | medium | high | The update check runs every Yjs update against a shadow document in `beforeSync`. REST writes run the same check. Tests cover 9 forged cases. | U1, U3, U5 | open |
| R-005 | security | A forged client fills the server log, because Hocuspocus writes a `console.error` for each refused update even with `quiet: true` | medium | low | The client treats `invalid-update` as final and does not resend. The server logs one structured line per refusal. A per-connection limit is deferred with rate limits. | U3 | accepted |
| R-006 | technical | A direct connection skips `onAuthenticate` and `beforeSync`, so a REST write that skips the check stores bad data | medium | high | The REST path parses input with the board-model checks and runs the update check on the resulting change before it applies. A test sends a bad PATCH and reads the document back. | U5 | open |
| R-007 | technical | A refused client keeps its bad local state and loops on reconnect, resending it | medium | medium | canvas-web treats the `invalid-update` close as final, stops the provider, and shows a reload prompt. The local copy keeps the bad state until reload, which loads the server copy. | U7 | open |
| R-008 | technical | The shadow document drifts from the live one and refuses a valid update | low | medium | The shadow mirrors every applied live update. A refusal rebuilds it from the live document. A seeded test compares the two after mixed writers. | U3 | open |
| R-009 | technical | The shadow document doubles memory per loaded canvas | high | low | A 2,000-sticky canvas holds about 500 KB, so the shadow adds about 500 KB. The server unloads both when the last client leaves. | U3 | accepted |
| R-010 | technical | Stored canvases from earlier rows hold data that the check now refuses, and a later edit to such a sticky fails | low | low | The check reads only the keys an update changes. Older data loads unchanged, and the client checks already enforced the same rules. | U3 | accepted |
| R-011 | technical | A writer that builds a sticky one field per transaction gets refused, because the first update holds an empty map | low | medium | `addSticky` and the REST path write the whole map in one transaction. The agent API reference states the rule for Yjs agents. | U1, U9 | open |
| R-012 | operational | The event stream holds a socket per agent, and many idle streams load the server | low | medium | At most 20 active tokens per canvas. The stream ignores client messages except ping and caps inbound frames at 1 MiB. Rate limits are deferred. | U6 | open |
| R-013 | technical | The `onUpgrade` hook throws `null` to stop the default upgrade, and a thrown non-object elsewhere sticks a Yjs connection | low | medium | Only `onUpgrade` and `onRequest` throw `null`, as Hocuspocus expects there. Every `beforeSync` and `onAuthenticate` refusal throws an object. | U3, U6 | open |
| R-014 | operational | A token passed as `?token=` on the event stream lands in a proxy or access log | medium | medium | The server never logs request URLs with their query. The reference page tells agents to prefer the `Authorization` header. | U6, U9 | open |
| R-015 | technical | The `ws` package adds a second WebSocket stack beside crossws inside Hocuspocus | low | low | `ws` serves only the event stream path. The sync path stays on Hocuspocus. An integration test covers both on one port. | U6 | open |

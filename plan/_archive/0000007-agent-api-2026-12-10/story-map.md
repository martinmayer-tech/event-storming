---
title: "Story Map - 0000007-agent-api"
summary: "The backbone of activities and steps, with the requirement that covers each step."
---
# Story Map - 0000007-agent-api

> Each row is one step under an activity. The Requirement cell names a requirement or a gap.

## Backbone

| Activity | Step | Story | Requirement |
|----------|------|-------|-------------|
| Manage agent tokens | Open the **Agents** section of the **Share** panel as the owner | US-001 | REQ-001 |
| Manage agent tokens | Add a token with a name, a role, and an expiry | US-001 | REQ-001 |
| Manage agent tokens | Copy the secret, which the page shows once | US-001 | REQ-001 |
| Manage agent tokens | List the tokens of a canvas without their secrets | US-001 | REQ-001 |
| Manage agent tokens | Revoke a token and see its open connections close | US-001 | REQ-001 |
| Manage agent tokens | Keep tokens and revocations across a server restart | US-001 | REQ-001 |
| Manage agent tokens | Issue a token that spans several canvases or a whole account | none | gap: out of scope |
| Act on a canvas over REST | List and read stickies | US-002 | REQ-002 |
| Act on a canvas over REST | Add, edit, move, re-kind, and delete a sticky | US-002 | REQ-002 |
| Act on a canvas over REST | Export and import the canvas in the version 1 file format | US-002 | REQ-002 |
| Act on a canvas over REST | Join the Yjs sync endpoint with an agent token | US-001 | REQ-001 |
| Act on a canvas over REST | Read the API reference page and the OpenAPI file | US-002 | REQ-002 |
| Act on a canvas over REST | Call the canvas through an MCP server | none | gap: out of scope |
| Act on a canvas over REST | Stay under a per-token rate limit | none | gap: out of scope |
| Follow live changes | Open the event stream and receive a snapshot | US-003 | REQ-003 |
| Follow live changes | Receive each add, update, and delete with its actor | US-003 | REQ-003 |
| Follow live changes | Lose the stream when the token loses access | US-003 | REQ-003 |
| Follow live changes | See agent actions in the presence list and history | none | gap: out of scope |
| Trust the stored canvas | Refuse a Yjs update that breaks the schema | US-004 | REQ-004 |
| Trust the stored canvas | Refuse a REST write that breaks the schema | US-004 | REQ-004 |
| Trust the stored canvas | Show a reload prompt after an `invalid-update` refusal | US-004 | REQ-004 |
| Trust the stored canvas | Load a canvas stored before the check | US-004 | REQ-004 |

## Gaps

- Tokens that span canvases or an account: the design puts them out of scope. Each token binds to one canvas.
- An MCP server: row 0000008 builds it on this API.
- Per-token rate limits: the design defers them. Each canvas already caps a message at 1 MiB.
- Agent marks in presence and history: row 0000009 adds them. This row sends the actor kind and id that it reads.

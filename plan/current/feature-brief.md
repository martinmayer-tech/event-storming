---
title: "Feature Brief - Agent REST and WebSocket API"
summary: "Agents use scoped, revocable tokens and a versioned, documented API to do every canvas action, and the server checks every change."
status: "approved"
version: "0.7.0"
---
# Feature Brief - Agent REST and WebSocket API

**Feature ID:** 0000007-agent-api

## Business Goal

The north star names digital agents as collaborators beside humans. Today only a person with a browser sign-in can reach a canvas. This row gives agents their own tokens and a documented API, so an agent can do every canvas action a human can. It also makes the server check every change, because agents and modified clients skip the browser's checks.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Agent tokens | As a canvas owner, I issue a named token for an agent with the editor or viewer role, and revoke it at any time, so that I control what each agent may do | must-have | 1 |
| Canvas actions over REST | As an agent, I list, add, edit, move, re-kind, and delete stickies, and export and import the canvas, through a versioned REST API | must-have | 1 |
| Live changes over WebSocket | As an agent, I receive each sticky change as it happens, so that I react while humans edit | must-have | 1 |
| Server-side validation | As a canvas member, I trust that every stored sticky meets the schema, whoever wrote it | must-have | 1 |
| API reference | As an agent developer, I read one reference page and an OpenAPI file that cover every agent action | must-have | 1 |

## Waves

One wave. Every story depends on the agent token check.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `sync-server` | Agent token store and checks, agent REST routes, the JSON event stream, and the update check |
| `board-model` | A shared schema check that the server and clients both run |
| `canvas-web` | An **Agents** section in the **Share** panel for the owner |
| `e2e` | Browser tests for issuing a token, an agent edit, and revocation |

### Data Ownership

- `sync-server` owns the new agent token table. It stores a hash of each secret, never the secret.
- `sync-server` keeps owning `canvas_documents`. Every writer reaches it through the same update check.

### Integration Points

- Agents call `/api/v1` with `Authorization: Bearer {agent token}`.
- Agents open the event stream WebSocket under `/api/v1`.
- Agents written in JavaScript may also join the Yjs sync endpoint with an agent token.

## Stack

No new runtime library unless the spike shows a need. The server keeps raw node:http handlers, Hocuspocus 4.10, `pg`, and `jose`.

## Scope Boundaries

### In Scope

- Agent token issue, list, and revoke by the canvas owner, through the API and the **Share** panel.
- REST sticky actions, canvas export, and canvas import for agents and signed-in humans.
- A JSON event stream of sticky changes.
- Server-side validation of every Yjs update and every REST write (backlog 0000013).
- The OpenAPI file and an agent API reference page.

### Out of Scope

- The MCP server. Row 0000008 builds it on this API.
- Presence and edit history marks for agent actions. Row 0000009 adds them.
- Tokens that span several canvases or act for a whole account.

### Deferred

- Per-token rate limits. Each canvas already caps message size. A limit blocks nothing in this row.

## Non-Functional Requirements

| Category | Target |
|----------|--------|
| Revocation | A revoked token loses every open connection within 1 s and fails its next request |
| REST latency | A sticky write reaches a connected browser with p95 below 200 ms on a local run |
| Validation cost | The update check adds less than 5 ms p95 per update at 2,000 stickies |
| Token secrecy | The server stores only a SHA-256 hash, and logs never hold a secret |
| Compatibility | Every existing `/api/v1` route and the browser client keep working unchanged |

## Constraints and Assumptions

### Constraints

- The API stays at `/api/v1`. New routes add to it without breaking it.
- One component owns each piece of data. Only `sync-server` writes the token table.

### Assumptions

- An agent works on one canvas per token.
- The owner keeps the secret safe after the page shows it once.

## Scenario Paths

**Happy path:** the owner opens **Share**, adds an agent token named "Summariser" as editor, and copies the secret. The agent lists the stickies, adds a domain event, and moves it. The browser shows both changes at once.

**First-run path:** a canvas with no tokens shows an empty **Agents** list and an **Add agent** control to the owner only.

**Error / sad path:** an agent sends text of 600 characters and gets 400 `invalid-sticky`. A forged client sends the same through Yjs, and the server refuses the update. A revoked token gets 401 `invalid-token`.

**Cross-session continuity:** tokens survive a server restart. A revocation stays in force after a restart.

## Acceptance Criteria

The requirement files in `plan/current/requirements/` hold the criteria.

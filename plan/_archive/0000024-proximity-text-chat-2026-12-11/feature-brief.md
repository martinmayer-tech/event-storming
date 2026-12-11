---
title: "Feature Brief - Proximity text chat"
summary: "Collaborators near each other on the canvas chat in text. Agents send and read chat through the API and MCP tools."
status: "approved"
version: "0.15.0"
---
# Feature Brief - Proximity text chat

**Feature ID:** 0000024-proximity-text-chat

## Business Goal

The human's proximity chat whiteboard experiment lets people who work near each other on a board talk. This row brings text chat to the canvas. A message carries the canvas point it came from. A reader sees the messages sent near their own view. Agents send and read chat through the REST API and MCP tools, so they keep parity with people.

## Features

| Feature | User Stories | Priority | Wave |
|---------|-------------|----------|------|
| Chat record | As a collaborator, I send a short message from my place on the canvas, so that people nearby read it | must-have | 1 |
| Chat panel | As a collaborator, I read and send messages near my view in a chat panel, by mouse or keyboard | must-have | 1 |
| REST chat | As an agent, I send and read chat through the REST API at a canvas point I choose | must-have | 1 |
| MCP chat | As an agent, I send and read chat through MCP tools, so that I need no HTTP code | must-have | 1 |

## Waves

One wave. The panel and the agent routes share one chat store.

## Target Architecture

### Components

| Component | Change |
|-----------|--------|
| `sync-server` | An in-memory chat store, `POST` and `GET /api/v1/canvases/{canvasId}/chat`, a rate limit, and a stateless `chat` push |
| `canvas-web` | A chat panel that sends from the view centre and shows messages near the view |
| `agent-mcp` | Tools `send_chat` and `read_chat` |
| `e2e` | Two browsers near each other chat, a far browser sees nothing, and an agent message reaches a browser |

### Data Ownership

- `sync-server` owns chat messages. It keeps them in memory only. Other components reach them through `/api/v1` and the stateless push.

### Integration Points

- The sync server pushes each new message to every browser of the canvas. Each browser shows only the messages near its view.
- `agent-mcp` calls both chat routes with its agent token.

## Stack

No new library.

## Scope Boundaries

### In Scope

- Text messages of 1 to 500 characters with a canvas point.
- A nearby filter with a radius of 1,000 canvas units.
- The latest 200 messages per canvas for up to 24 hours, in memory.

### Out of Scope

- Voice, which row 22 covers.
- Direct messages, message edits, and message deletes.
- Chat on the agent event stream. Agents read chat through the chat route.

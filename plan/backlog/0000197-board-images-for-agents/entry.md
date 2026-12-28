---
title: "Backlog Entry: 0000197 - Board images for agents through the API and MCP"
summary: "Agents can read the board only as text. A server-side image render through REST and an MCP tool would let them check the layout they built."
status: "open"
priority: "medium"
theme: "agents"
---
# Backlog Entry: 0000197 - Board images for agents through the API and MCP

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

An agent that builds a board through the MCP tools can't see the result. In the live MCP tests, the agent couldn't judge the layout. The human had to look, and found problems the summary didn't show, such as a hidden lane title and empty space above the lanes. The agent could only take screenshots through a browser, and only of the current view.

## Suggested Action

- Render a board image on the server, from the same layout code the app uses.
- Add `GET /api/v1/canvases/{canvasId}/image` with the area, scale, and format options of the image export.
- Add an MCP tool, such as `get_board_image`, that returns the image as MCP image content, sized for a model's context.
- Respect the token's role and the board's access rules, and rate-limit the route.

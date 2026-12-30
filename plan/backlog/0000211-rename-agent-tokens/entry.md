---
title: "Backlog Entry: 0000211 - Rename agent tokens, and abbreviate long agent names on stickies"
summary: "Let an owner rename a board token or a team token, show the new name everywhere, and keep a long name inside every sticky."
status: "open"
priority: "high"
theme: "agents"
---
# Backlog Entry: 0000211 - Rename agent tokens, and abbreviate long agent names on stickies

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

The human asked: "Allow tokens to be renamed. Abbreviate if too long on stickies." Today a token keeps the name it got at creation. The only way to change it is to revoke the token and issue a new one, which gives the agent a new secret and a new author id. A sticky's author line clips a name by an average character width, so a name of wide characters can still run past the sticky's edge.

## Suggested Action

- Add **Rename** to each active or expired token, in the Share panel and on the **Agent tokens** page. It changes only the name, with the rules of a new token.
- Add `PATCH /api/v1/canvases/{canvasId}/agent-tokens/{tokenId}` and `PATCH /api/v1/team/agent-tokens/{tokenId}`, with the role rules of ADR-0211.
- Show the new name on stickies, presence, chat, history, the report, board images, and the PDF. Record in an ADR what a rename changes in each copy of the name.
- Keep a long name inside every sticky kind, in the app and in images, beside pins and reaction pills. Show the full name in a tooltip and to screen readers.

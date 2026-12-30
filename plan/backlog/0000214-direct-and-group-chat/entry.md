---
title: "Backlog Entry: 0000214 - Direct and group chat and voice"
summary: "Chat and voice with one person or a fixed group of a board, as well as with the people nearby."
status: "open"
priority: "high"
theme: "collaboration"
---
# Backlog Entry: 0000214 - Direct and group chat and voice

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-30

---

## Problem

Chat and voice reach only the people near your view on a board (ADR-0213). The human asked for chat with one person or a fixed group of people, as well as by proximity. The human also asked for direct voice to a person or a group.

## Suggested Action

- Store direct and group messages in this app's PostgreSQL, so they reach people who are offline and last beyond 24 hours, with unread counts.
- Let the board owner make fixed groups, such as "Facilitators", from the people with access. Let anyone with access message one person directly.
- Run each conversation's voice in a private side space of the proximity service, with one voice at a time and an explicit switch.
- Remove a person from every side space when they leave a group or lose the board.
- Give agents the same routes and MCP tools, with membership checks.

---
title: "Backlog Entry: 0000019 - Sticky body cap for escaped JSON"
summary: "A valid sticky with full text and a full note can exceed the 4096-byte body cap when a client escapes non-ASCII."
status: "open"
priority: "low"
theme: "api"
---
# Backlog Entry: 0000019 - Sticky body cap for escaped JSON

**Source feature:** 0000010-pain-points-tech-notes

**Source phase:** P3

**Deferral source:** security finding S-003

**Date filed:** 2026-12-10

---

## Problem

The REST API caps each body at 4096 bytes in `src/sync-server/src/api.ts`. A sticky may hold 500 characters of text and 500 of note. Some clients, such as Python `json.dumps`, escape each non-ASCII character as six bytes. That body then reaches about 6033 bytes, and the server answers 400 `body-too-large` to a valid write.

## Suggested Action

- Raise the cap for the sticky routes to 8192 bytes, and keep 4096 bytes for the other routes.
- Or state the escape case in `openapi.yaml` and `docs/agent-api.md`.
- Add a test that posts full text and a full note as escaped JSON.

## Why Deferred

JavaScript clients, the MCP server included, send about 3033 bytes for the same sticky. The browser writes through Yjs, not REST. The case needs a non-JavaScript client and text that is mostly non-ASCII.

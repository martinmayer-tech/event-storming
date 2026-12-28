---
title: "Backlog Entry: 0000196 - Export a wrap-up report of the board"
summary: "After a workshop, teams need the content in text form: the timeline, pivotal events, hotspots, opportunities, and vote results as Markdown and CSV."
status: "open"
priority: "medium"
theme: "export"
---
# Backlog Entry: 0000196 - Export a wrap-up report of the board

**Source feature:** none

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-28

---

## Problem

The JSON canvas file suits import, not reading. After the wrap-up, people need the findings in a document or a tracker. Today they copy sticky text by hand.

## Suggested Action

- Add **Export report** as Markdown, with:
  - the domain events in timeline order, per lane
  - the pivotal events, and the stretches of the flow between them
  - each hotspot and opportunity with its event, and the hotspots still open
  - the vote results, ranked
  - the glossary
  - an image of the board, when image export exists
- Add a CSV of every sticky with its kind, text, lane, frame, author, flags, and votes, for spreadsheets and trackers.
- Offer the same report through the REST API and an MCP tool, so an agent can draft follow-up work from it.

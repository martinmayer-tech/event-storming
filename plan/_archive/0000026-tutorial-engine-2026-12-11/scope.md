---
title: "Scope - Tutorial engine and first steps"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.17.0"
---
# Scope - Tutorial engine and first steps

**Feature:** 0000026-tutorial-engine
**Version:** 0.17.0

## In Scope

- A pure step engine over canvas snapshots with no sticky text (REQ-001, ADR-0038).
- Six steps from welcome to the first timeline move (REQ-002).
- A **Tutorial** button and panel with keyboard use, text states, and a live region (REQ-003).
- Saved progress in localStorage per subject and canvas, cleared at sign-out (REQ-004).
- A Playwright test with two browsers and an axe check of the open panel (REQ-003).

## Out of Scope

- Later EventStorming steps: timeline enforcement, hotspots, actors, commands, policies, read models, aggregates, and tech notes. Row 24 covers them.
- Collaboration steps for sharing, presence, and history. Row 25 covers them.
- Proximity chat and voice steps. Row 26 covers them.
- Progress that follows a person to another browser.
- A tutorial for agents. Agents use `docs/agent-api.md` and `docs/agent-mcp.md`.

## Deferred

- None.

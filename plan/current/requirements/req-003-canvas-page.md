---
title: "Requirement: REQ-003 - Canvas page"
summary: "The React and PixiJS page that renders and edits one canvas."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-003 - Canvas page

**Feature:** 0000001-walking-skeleton
**Source:** US-003
**Priority:** must-have

## User Story

As a facilitator, I open a canvas URL and add a sticky, so that the team sees the start of a map.

## Functional Requirements
- The path `/c/{canvasId}` opens that canvas. The path `/` redirects to a new random canvas id.
- PixiJS draws each sticky as a coloured rectangle with its text.
- A list with the label "Stickies" mirrors every sticky as text for assistive technology and tests.
- An "Add sticky" button adds a sticky with the text from a text box.
- A status line reads "Connected" or "Disconnected".

## Acceptance Criteria
- [ ] AC-1: Empty canvas
  - Given a new canvas id
  - When the page loads
  - Then the "Stickies" list holds no items and the canvas draws no sticky
- [ ] AC-2: Add a sticky
  - Given an open canvas
  - When the facilitator types "Order placed" and selects "Add sticky"
  - Then the "Stickies" list shows "Order placed"
- [ ] AC-3: Connection status
  - Given the page loads with the sync server down
  - When the provider fails to connect
  - Then the status line reads "Disconnected"

## Dependencies
- REQ-001, REQ-002

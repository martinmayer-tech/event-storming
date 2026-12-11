---
title: "Requirement: REQ-002 - Chat panel"
summary: "A browser chat panel sends from the view centre and shows the messages near the view."
status: "active"
version: "0.15.0"
---
# Requirement: REQ-002 - Chat panel

**Feature:** 0000024-proximity-text-chat
**Source:** US-002
**Priority:** must-have

## User Story

As a collaborator, I read and send messages near my view in a chat panel, by mouse or keyboard.

## Functional Requirements
- Component: canvas-web.
- `StickyScene` gives the page its view centre in canvas units through `SceneNavigation.viewCentre()`.
- `session.ts` parses the stateless `chat` push and drops a message of a bad shape. `onChat` hands each message to listeners.
- `chatApi.ts` calls `POST /chat` and `GET /chat?after&x&y` with the OIDC token, as `historyApi.ts` does.
- A **Chat** button opens `ChatPanel`.
  - At open, the panel loads the messages near the view centre.
  - A pushed message shows when it lies within 1,000 canvas units of the view centre at arrival. The sender always sees their own message.
  - Each row shows the sender name, a text "Agent" label for an agent, the time, and the text.
  - The log uses `role="log"` with polite live updates. An empty log reads "No messages nearby".
  - A labelled text box and a **Send** button send. Enter sends, and Shift+Enter adds a line break.
  - A refused send shows the reason: "Message is empty or too long", "Too many messages. Wait a moment.", or "Chat is unavailable".
  - A note reads "Everyone on this canvas can read chat. This panel shows messages sent near your view."

## Acceptance Criteria
- [ ] AC-1: An empty panel
  - Given a canvas with no chat
  - When a person opens the chat panel
  - Then the log reads "No messages nearby" and the note shows
- [ ] AC-2: Near messages show and far ones do not
  - Given an open panel with the view centre at (0, 0)
  - When pushes arrive from (300, 400), from (5,000, 0), and a malformed push
  - Then only the message from (300, 400) shows, with its sender, and an agent sender carries the "Agent" label
- [ ] AC-3: Sending by keyboard
  - Given an open panel and the view centre at (120, -40)
  - When the person types a message and presses Enter
  - Then the panel posts the text with x 120 and y -40, clears the box, and shows the message
  - And a 429 answer shows "Too many messages. Wait a moment." and keeps the text

## Dependencies
- REQ-001: the push
- REQ-003: the routes

## Input Validation

- [ ] Input source: the stateless `chat` push and the `GET /chat` body
- [ ] Allowed character pattern: the board-model checks for text and point
- [ ] maximum length: 500 code points of text
- [ ] Failure behaviour: the panel drops a message that fails a check
- [ ] Logging policy: raw value not logged

---
title: "Requirement: REQ-001 - Chat store and push"
summary: "The sync server keeps recent chat in memory, checks each message, limits the send rate, and pushes each message to the browsers of the canvas."
status: "active"
version: "0.15.0"
---
# Requirement: REQ-001 - Chat store and push

**Feature:** 0000024-proximity-text-chat
**Source:** US-001
**Priority:** must-have

## User Story

As a collaborator, I send a short message from my place on the canvas, so that people nearby read it.

## Functional Requirements
- Component: board-model exports `CHAT_RADIUS` (1,000), `MAX_CHAT_TEXT_LENGTH` (500), and `CHAT_COORDINATE_LIMIT` (1e10).
  - `normaliseChatText(text)` trims the text. It returns null for an empty text or one over 500 code points.
  - It also returns null for a text with a control character other than a line break or tab.
  - `isChatPoint(x, y)` accepts finite numbers with an absolute value of at most 1e10.
  - `isNearChat(point, centre)` holds when the distance is at most `CHAT_RADIUS`.
- Component: sync-server `src/chat.ts` holds a chat store in memory, one list per canvas.
  - Each message holds `seq`, `at`, `actor { kind, id, name }`, `text`, `x`, and `y`. `seq` starts at 1 per canvas and grows by 1.
  - The store keeps at most 200 messages per canvas and drops messages older than 24 hours.
  - Each actor may add 10 messages per 10 s on one canvas. The 11th within the window fails with `rate-limited`.
  - `list(canvasId, after, near?)` returns the messages above `after`, oldest first, near the point when the call names one. An `after` above the latest `seq` counts as 0, so a client that outlived a restart reads again.
- The server pushes `{ "type": "chat", "message": ChatMessage }` to every connection of the canvas as a stateless message.
- No log line holds chat text.

## Acceptance Criteria
- [ ] AC-1: An empty canvas has no chat
  - Given a canvas with no message
  - When a client lists chat after 0
  - Then the list is empty and the cursor reads 0
- [ ] AC-2: Messages keep order, caps, and the near filter
  - Given a canvas
  - When 3 actors add 205 messages over time, some far from a point
  - Then `seq` runs from 1 with no gap, the store keeps the newest 200, and a message older than 24 hours drops
  - And a list near the point returns only messages within 1,000 canvas units, oldest first
- [ ] AC-3: Bad input and floods fail
  - Given a canvas
  - When an actor adds an empty text, a 501-character text, a text with a NUL, or a point of 1e11
  - And the actor adds an 11th message within 10 s
  - Then each fails with `invalid-body` or `rate-limited`, and the store holds no such message

## Dependencies
- ADR-0035: chat design
- ADR-0023: verified actor names

## Input Validation

- [ ] Input source: chat text and point from a REST body
- [ ] Allowed character pattern: any Unicode text except control characters, apart from line break and tab
- [ ] maximum length: 500 code points after a trim
- [ ] Failure behaviour: the store refuses the message and the route answers 400 `invalid-body`
- [ ] Logging policy: raw value not logged

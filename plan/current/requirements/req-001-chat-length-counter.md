---
title: "Requirement: REQ-001 - Chat length counter"
summary: "The chat field shows the characters left, marks a draft over 500 as invalid, and links its error."
status: "active"
version: "0.23.3"
---
# Requirement: REQ-001 - Chat length counter

**Feature:** 0000039-chat-length-counter
**Source:** US-001
**Priority:** must-have

## User Story

As a person writing a chat message, I see how many characters stay free. I can then fit the message before I send it.

## Functional Requirements
- Component: canvas-web.
- Under the field, `ChatPanel` shows "N characters left". N is `MAX_CHAT_TEXT_LENGTH` minus the code points of the trimmed draft.
- Past the limit, the counter reads "N characters over", and the field sets `aria-invalid="true"`.
- The field's `aria-describedby` names the panel note, the counter, and the error paragraph while it shows.
- The field sets no `maxLength`. The send check stays as today.

## Acceptance Criteria
- [ ] AC-1: The counter shows the characters left
  - Given an open chat panel
  - When a person types a draft of 498 code points, with emoji and outer spaces
  - Then the counter reads "2 characters left"
- [ ] AC-2: A draft over the limit reads invalid
  - Given a draft of 501 code points
  - When the person reads the field
  - Then the counter reads "1 character over", and the field has `aria-invalid="true"`
- [ ] AC-3: The error links to the field
  - Given a draft over the limit
  - When the person presses Send
  - Then the error "Message is empty or too long" shows, and the field's description names it

## Dependencies
- None

## Input Validation

- [ ] Input source: the chat field
- [ ] Allowed character pattern: as today, checked by `normaliseChatText`
- [ ] maximum length: 500 code points after a trim
- [ ] Failure behaviour: the counter reads over, and Send shows the error
- [ ] Logging policy: raw value not logged

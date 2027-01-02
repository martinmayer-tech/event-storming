---
title: "Requirement: REQ-005 - Free text and plain stickies"
summary: "People place free text and plain stickies in any palette colour."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - Free text and plain stickies

**Feature:** 0000236-text-and-plain-stickies
**Source:** US-003
**Priority:** must-have

## User Story

As a participant, I place free text and plain stickies in any colour, so that a retro or a brainstorm needs no EventStorming kind.

## Functional Requirements
- The **Text** tool places free text at the press and opens it for typing. Empty text left behind goes away.
- The **Sticky note** tool places a plain sticky in the chosen colour and opens it for typing.
- The toolbar changes the colour of a selected text or plain sticky, and the font size of a text.

## Acceptance Criteria
- [ ] AC-1: free text
  - Given an editor with the Text tool
  - When they click the board and type "Went well"
  - Then the text shows with no card
- [ ] AC-2: plain sticky
  - Given an editor with the Sticky note tool and pink chosen
  - When they click the board and type "More demos"
  - Then a pink square sticky shows with the text
- [ ] AC-3: empty text goes
  - Given a new free text
  - When the person leaves it empty
  - Then no item stays

## Dependencies
- ADR-0241

## Input Validation

- [ ] Input source: the text editor and the toolbar
- [ ] Allowed character pattern: any text without control characters other than line breaks
- [ ] maximum length: 2,000 code points
- [ ] Failure behaviour: the editor stops at the limit
- [ ] Logging policy: none

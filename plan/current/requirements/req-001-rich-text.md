---
title: "Requirement: REQ-001 - Rich text with bold, lists, and links"
summary: "Item and sticky text takes a Markdown subset that the board draws as styles, with a format bar, keys, and links that open in a new tab."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-001 - Rich text with bold, lists, and links

**Feature:** 0000245-rich-text
**Source:** US-001
**Priority:** must-have

## User Story

As a participant, I format words, write lists, and add links in stickies, shapes, and free text, so that notes carry emphasis.

## Functional Requirements
- Text takes the subset of ADR-0251. The board draws bold, italic, bullets, numbers, and links.
- The editor shows a format bar with **Bold**, **Italic**, **List**, and **Link**. Ctrl or Cmd with B, I, or K does the same.
- A selected item with a link shows **Open link**, which opens a new tab with no opener.
- Search reads the plain words. The board image draws the styles.

## Acceptance Criteria
- [ ] AC-1: styles
  - Given a shape with the text `**Ship** it` and a line `- one`
  - When the board draws it
  - Then "Ship" draws bold and "one" follows a bullet dot
- [ ] AC-2: no script
  - Given the text `[x](javascript:alert(1))` and `<b>hi</b>`
  - When the board draws it
  - Then no link exists and the text draws as typed
- [ ] AC-3: search
  - Given a sticky `**Order** placed`
  - When a person searches "order placed"
  - Then it matches

## Dependencies
- ADR-0251

## Input Validation

- [ ] Input source: the item editor, the sticky editor, and the item and sticky routes
- [ ] Allowed character pattern: the item text rules of ADR-0240
- [ ] maximum length: 2,000 code points
- [ ] Failure behaviour: the update check refuses longer text, as before
- [ ] Logging policy: no log holds item text

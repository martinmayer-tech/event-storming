---
title: "Requirement: REQ-001 - Edit focus after a remote delete"
summary: "When another person deletes the sticky under edit, the form closes, the page names the sticky, and focus lands in a known place."
status: "active"
version: "0.24.1"
---
# Requirement: REQ-001 - Edit focus after a remote delete

**Feature:** 0000043-remote-delete-edit-focus
**Source:** US-001
**Priority:** must-have

## User Story

As an editor, I keep my place when another person deletes the sticky I am editing. I hear what happened.

## Functional Requirements
- Component: canvas-web.
- When the sticky under edit leaves the sticky list, the page clears `editingId`.
- The live region reads "Another person deleted {kind name}: {text}" (ADR-0059).
- If focus sat on the page body after the form left, focus moves to the next sticky's **Edit** button. With no next sticky, it moves to **Sticky text**.
- If focus sits on another control, it stays there.

## Acceptance Criteria
- [ ] AC-1: Focus lands on the next sticky
  - Given an editor with the form open on the first of two stickies, and focus in its **Text** field
  - When another client deletes that sticky
  - Then the form closes, and focus moves to the second sticky's **Edit** button
  - And the live region reads "Another person deleted" with the sticky's label
- [ ] AC-2: Focus falls back to Sticky text
  - Given an editor with the form open on the only sticky
  - When another client deletes it
  - Then focus moves to **Sticky text**
  - But focus on another control before the delete stays there

## Dependencies
- None

## Input Validation

- [ ] Input source: remote Yjs updates
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a missing next sticky falls back to **Sticky text**
- [ ] Logging policy: raw value not logged

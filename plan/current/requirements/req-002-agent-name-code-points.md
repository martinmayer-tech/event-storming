---
title: "Requirement: REQ-002 - Agent name code points"
summary: "The Agent name field allows 64 code points after a trim, as the server does."
status: "active"
version: "0.24.18"
---
# Requirement: REQ-002 - Agent name code points

**Feature:** 0000063-text-length-code-points
**Source:** US-002
**Priority:** must-have

## User Story

As an owner, I can name an agent with up to 64 characters, emoji included.

## Functional Requirements
- Component: canvas-web (ADR-0079).
- The **Agent name** field sets no `maxLength`, which counts UTF-16 units.
- **Add agent** trims the name and counts code points. Past 64 it shows an error and sends nothing.

## Acceptance Criteria
- [ ] AC-1: An emoji name passes
  - Given an owner types a name of 40 emoji
  - When the owner presses **Add agent**
  - Then the page issues the token with all 40 emoji in the name
- [ ] AC-2: A long name fails on the page
  - Given an owner types a name of 65 code points
  - When the owner presses **Add agent**
  - Then the page shows "Use at most 64 characters for the agent name." and sends no request

## Dependencies
- None

## Input Validation

- [ ] Input source: the **Agent name** field
- [ ] Allowed character pattern: unchanged. The server refuses control characters.
- [ ] maximum length: 64 code points after a trim
- [ ] Failure behaviour: the section error text, with no request
- [ ] Logging policy: unchanged

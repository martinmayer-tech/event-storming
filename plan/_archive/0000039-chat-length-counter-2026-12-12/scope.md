---
title: "Scope - Chat length counter"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.23.3"
---
# Scope - Chat length counter

**Feature:** 0000039-chat-length-counter
**Version:** 0.23.3

## In Scope

- The counter, the invalid state, and the error link on the chat field (REQ-001, ADR-0053).

## Out of Scope

- A hard `maxLength` on the field.
- A change to the server check or the 500 limit.
- Counters on other fields, such as the sticky text and note.

## Deferred

- None.

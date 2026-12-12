---
title: "Scope - Sticky lone surrogate"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.46"
---
# Scope - Sticky lone surrogate

**Feature:** 0000091-sticky-lone-surrogate
**Version:** 0.24.46

## In Scope

- The sticky text and note checks, and the canvas file parser (REQ-001, ADR-0107).
- Their tests, and the docs that state the rule.

## Out of Scope

- Chat text. The chat store keeps each message in memory as sent.

## Deferred

- None.

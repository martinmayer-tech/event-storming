---
title: "Scope - Sign-out failure"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.4"
---
# Scope - Sign-out failure

**Feature:** 0000046-sign-out-failure
**Version:** 0.24.4

## In Scope

- The pending state, the failure alert, and the retry in the user menu (REQ-001, ADR-0062).

## Out of Scope

- Changes to the sign-out steps or their order in `signOutInOrder`.
- A restart of the canvas session after a failed sign-out.

## Deferred

- None.

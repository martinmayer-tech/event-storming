---
title: "Scope - Offline diff sync"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.26"
---
# Scope - Offline diff sync

**Feature:** 0000071-offline-diff-sync
**Version:** 0.24.26

## In Scope

- The Yjs socket cap of 16 MiB (REQ-001, ADR-0087).
- Its tests and docs.

## Out of Scope

- An offline diff over 16 MiB. It still closes with 1009, and the page keeps reconnecting.

## Deferred

- None.

---
title: "Scope - NUL text in stored records"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.20"
---
# Scope - NUL text in stored records

**Feature:** 0000065-nul-text-refused
**Version:** 0.24.20

## In Scope

- The U+FFFD swap in `excerptOf` (REQ-001, ADR-0081).
- The NUL check in `isProgressRecord` (REQ-002).
- The `openapi.yaml` text for the excerpt and the progress body.
- Their tests and docs.

## Out of Scope

- Refusing U+0000 in sticky text. The browser writes text through Yjs, and a refusal would break typing and older canvases.
- Chat, agent names, and invite emails, which already refuse control characters.

## Deferred

- None.

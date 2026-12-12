---
title: "Scope - Coverage counts"
summary: "Defines explicit boundaries of what is in scope and out of scope."
status: "active"
version: "0.24.2"
---
# Scope - Coverage counts

**Feature:** 0000059-canvas-web-coverage-counts
**Version:** 0.24.2

## In Scope

- The counts in four `docs/test-coverage.md` files: canvas-web, board-model, sync-server, and e2e (REQ-001).
- The guard test in `src/e2e/repo/coverage-counts.test.ts` and the e2e Vitest include (REQ-002, ADR-0075).
- The e2e manifest and docs.

## Out of Scope

- A check that each per-file count matches its suite. Only a suite run can count tests, so the agent checked them by hand.
- The agent-mcp doc, whose counts already match.

## Deferred

- None.

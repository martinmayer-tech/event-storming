---
title: "Requirement: REQ-001 - Canvas load test"
summary: "One command loads a canvas with people and agents and reports latency and convergence."
status: "active"
version: "0.24.10"
---
# Requirement: REQ-001 - Canvas load test

**Feature:** 0000124-canvas-load-test
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I run one command and read how a busy canvas performs and whether it converges.

## Functional Requirements
- Component: e2e (ADR-0139).
- `pnpm perf:load` runs 50 people and 10 agents on one canvas by default. `LOAD_PEOPLE`, `LOAD_AGENTS`, and `LOAD_ROUNDS` change the size.
- People add, move, and delete stickies through Hocuspocus behind the 50 ms delay proxy. Agents add, edit, and delete stickies over REST.
- The run fails unless every client and `GET /stickies` list the same stickies within 10 s of the last write.
- It writes `load-report.json` and `load-report.md` with the p50, p95, and max for person and agent edits.

## Acceptance Criteria
- [ ] AC-1: Load run with people and agents
  - Given a memory sync server and Keycloak
  - When `pnpm perf:load` runs with the default size
  - Then the report lists 50 people, 10 agents, and the latency of each actor kind
  - And every client and `GET /stickies` list the same stickies
- [ ] AC-2: Options checked
  - Given a size of 0 people, a negative agent count, or more than 20 agents
  - When the load run starts
  - Then it throws a `RangeError` and opens no connection

## Dependencies
- ADR-0018, ADR-0019, ADR-0021

## Input Validation

- [ ] Input source: `LOAD_PEOPLE`, `LOAD_AGENTS`, and `LOAD_ROUNDS`
- [ ] Allowed character pattern: whole numbers
- [ ] maximum length: agents at most 20, the canvas token limit
- [ ] Failure behaviour: `RangeError` before any connection
- [ ] Logging policy: the report holds no token

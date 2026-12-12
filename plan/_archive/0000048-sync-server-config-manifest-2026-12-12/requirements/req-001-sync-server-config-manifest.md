---
title: "Requirement: REQ-001 - Sync server configuration in its manifest"
summary: "The sync-server manifest and interface contract name every environment variable that the code reads, and a test keeps them in step."
status: "active"
version: "0.18.3"
---
# Requirement: REQ-001 - Sync server configuration in its manifest

**Feature:** 0000048-sync-server-config-manifest
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I find every sync-server setting in its manifest, so I configure a deployment without reading the code.

## Functional Requirements
- Component: sync-server.
- The manifest gains an `Environment` contract input. It names each variable with its default or rule (ADR-0064).
- A test reads every `env.NAME` and `env["NAME"]` in `src/`. It checks that the manifest input and the interface contract table name the same set.
- The interface contract names `src/iceServers.ts` as the reader of `TURN_URLS` and `TURN_SECRET`.

## Acceptance Criteria
- [ ] AC-1: The manifest names every variable the code reads
  - Given the sync-server source
  - When the test collects each variable name it reads
  - Then the manifest `Environment` input names each one, and no other
- [ ] AC-2: The interface contract table matches the code
  - Given the Environment table in `src/sync-server/docs/interface-contract.md`
  - When the test compares it with the names in the source
  - Then the table lists the same set
  - And a new read with no doc row fails the test

## Dependencies
- None

## Input Validation

- [ ] Input source: none. The test reads repository files.
- [ ] Allowed character pattern: not applicable
- [ ] maximum length: not applicable
- [ ] Failure behaviour: the test names each missing or extra variable
- [ ] Logging policy: the manifest and the test hold no secret value

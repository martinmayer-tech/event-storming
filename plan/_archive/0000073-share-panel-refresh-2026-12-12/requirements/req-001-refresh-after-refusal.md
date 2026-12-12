---
title: "Requirement: REQ-001 - Refresh after refusal"
summary: "A refused change in the Share panel reloads the list before the refusal shows."
status: "active"
version: "0.24.23"
---
# Requirement: REQ-001 - Refresh after refusal

**Feature:** 0000073-share-panel-refresh
**Source:** US-001
**Priority:** must-have

## User Story

As a canvas owner, the Share panel shows the server's lists after a refused change.

## Functional Requirements
- Component: canvas-web (ADR-0089).
- A refused invite, withdraw, or removal reloads the access list.
- A refused agent add or revoke reloads the token list.
- The refusal text stays on screen after the reload.

## Acceptance Criteria
- [ ] AC-1: Access list reloads after a refused withdraw
  - Given the panel lists an invite that the server no longer holds
  - When the owner clicks **Withdraw** and the server answers 404
  - Then the panel lists the server's members and invites
  - And it shows the refusal
- [ ] AC-2: Token list reloads after a refused revoke
  - Given the panel lists a token that the server no longer holds
  - When the owner clicks **Revoke** and the server refuses
  - Then the panel lists the server's tokens
  - And it shows the refusal

## Dependencies
- None

## Input Validation

- [ ] Input source: Share panel clicks and form submits
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: the refusal shows after the reload
- [ ] Logging policy: unchanged

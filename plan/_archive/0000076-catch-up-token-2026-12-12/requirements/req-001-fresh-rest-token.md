---
title: "Requirement: REQ-001 - Fresh REST token"
summary: "Each REST call sends a token that the identity client renews near expiry."
status: "active"
version: "0.24.25"
---
# Requirement: REQ-001 - Fresh REST token

**Feature:** 0000076-catch-up-token
**Source:** US-001
**Priority:** must-have

## User Story

As a collaborator back from an outage, Chat and History show what happened while the link was down.

## Functional Requirements
- Component: canvas-web (ADR-0092).
- The share, history, chat, voice, and tutorial progress clients await their token getter before each request.
- The page gives each client `getAccessToken`, which renews a token with under 30 s left.

## Acceptance Criteria
- [ ] AC-1: Clients await the token
  - Given a client whose token getter resolves a token later
  - When the client makes a request
  - Then the request carries that token as its bearer
- [ ] AC-2: Chat catches up after a long outage
  - Given an open Chat panel and a token that expires during an outage
  - When an agent sends a message during the outage and the link returns
  - Then the panel shows the message

## Dependencies
- None

## Input Validation

- [ ] Input source: the identity client
- [ ] Allowed character pattern: unchanged
- [ ] maximum length: unchanged
- [ ] Failure behaviour: a failed renewal rejects the call, as other errors do
- [ ] Logging policy: no token in any log

---
title: "Requirement: REQ-001 - Browser security headers"
summary: "The page sends a Content Security Policy and three more headers."
status: "active"
version: "0.24.91"
---
# Requirement: REQ-001 - Browser security headers

**Feature:** 0000139-web-security-headers
**Source:** US-001
**Priority:** must-have

## User Story

As a signed-in person, I want my browser to refuse foreign scripts and servers, so that an injected script cannot take my session.

## Functional Requirements
- Component: canvas-web and e2e (ADR-0155).
- The page image sends `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy` on every response.
- The policy allows scripts and styles from the page origin only, with no inline script and no `eval`.
- The policy allows connections to the page, the sync server, and the identity provider only.
- The build stops on an address that is not a plain origin.

## Acceptance Criteria
- [ ] AC-1: Headers
  - Given the page image
  - When a browser asks for any path
  - Then the answer holds the four headers
- [ ] AC-2: The page works
  - Given a browser in each of three engines
  - When a person signs in and edits a canvas
  - Then the canvas draws and syncs
  - And the browser reports no blocked request
- [ ] AC-3: Foreign code
  - Given the open page
  - When a script tries an inline script, `eval`, or another server
  - Then the browser blocks it

## Dependencies
- ADR-0003, ADR-0013, ADR-0152, ADR-0154

## Input Validation

- [ ] Input source: build settings of the page
- [ ] Allowed character pattern: absolute URLs with a plain host name
- [ ] maximum length: none
- [ ] Failure behaviour: the build stops and names the setting
- [ ] Logging policy: the build prints the name of the setting

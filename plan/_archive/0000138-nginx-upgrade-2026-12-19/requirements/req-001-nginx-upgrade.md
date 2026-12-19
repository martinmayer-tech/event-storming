---
title: "Requirement: REQ-001 - Supported nginx release"
summary: "The page image runs nginx 1.30.9."
status: "active"
version: "0.24.90"
---
# Requirement: REQ-001 - Supported nginx release

**Feature:** 0000138-nginx-upgrade
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I want the page served by a supported nginx, so that I get its security fixes.

## Functional Requirements
- Component: canvas-web (ADR-0154).
- The page image builds on `nginx:1.30.9-alpine`.
- The built image serves the page, its assets, and deep links on port 5173.

## Acceptance Criteria
- [ ] AC-1: Supported release
  - Given the page image
  - When the container starts
  - Then it runs nginx 1.30.9
  - And the page, an asset, and `/c/{canvasId}` answer 200

## Dependencies
- ADR-0003

## Input Validation

- [ ] Input source: HTTP requests for the page
- [ ] Allowed character pattern: any path
- [ ] maximum length: none
- [ ] Failure behaviour: nginx answers with `index.html` for an unknown path
- [ ] Logging policy: nginx writes its access log

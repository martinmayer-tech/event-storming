---
title: "Requirement: REQ-001 - MCP URL query fragment"
summary: "The MCP config refuses a base URL with a query, a fragment, or user info."
status: "active"
version: "0.16.14"
---
# Requirement: REQ-001 - MCP URL query fragment

**Feature:** 0000115-mcp-url-query-fragment
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I get the one-line config error for a base URL the client cannot use.

## Functional Requirements
- Component: agent-mcp (ADR-0131).
- `urlSchema` refuses a value that holds `?` or `#`, or a URL with user info.
- `EVENT_STORMING_URL` and `EVENT_STORMING_OIDC_ISSUER` both use the rule.

## Acceptance Criteria
- [ ] AC-1: Unusable base URL refused
  - Given `EVENT_STORMING_URL` set to a URL with a query, a fragment, or user info
  - When the process starts
  - Then it exits with code 1 and the one stderr line `EVENT_STORMING_URL is invalid`
  - And the line never holds the value

## Dependencies
- None

## Input Validation

- [ ] Input source: the process environment
- [ ] Allowed character pattern: an `https` URL, or `http` to a loopback host, with no `?`, `#`, or user info
- [ ] maximum length: not constrained
- [ ] Failure behaviour: exit code 1 with one stderr line
- [ ] Logging policy: the line names the variable, never the value

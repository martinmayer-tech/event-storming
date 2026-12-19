---
title: "Requirement: REQ-001 - MCP token endpoint check"
summary: "The process sends the refresh token to an `https` or loopback address only, and follows no redirect."
status: "active"
version: "0.24.92"
---
# Requirement: REQ-001 - MCP token endpoint check

**Feature:** 0000140-mcp-token-endpoint-check
**Source:** US-001
**Priority:** must-have

## User Story

As an agent operator, I want the refresh token to travel over HTTPS only, so that nobody on the network can read it.

## Functional Requirements
- Component: agent-mcp (ADR-0156).
- The process sends the refresh token to an `https` URL or a loopback `http` URL only.
- Discovery and renewal follow no redirect.
- The log names an unprotected endpoint and never its address or the token.

## Acceptance Criteria
- [ ] AC-1: Protected endpoint
  - Given a discovery document with a plain `http` endpoint on another host
  - When the process renews
  - Then it sends no refresh token
  - And the log holds `problem: insecure-endpoint`
- [ ] AC-2: No redirect
  - Given a provider that answers with a redirect
  - When the process renews
  - Then the second address gets no request

## Dependencies
- ADR-0034, ADR-0074, ADR-0131

## Input Validation

- [ ] Input source: the discovery document of the provider
- [ ] Allowed character pattern: an `https` URL, or an `http` URL to a loopback host
- [ ] maximum length: none
- [ ] Failure behaviour: the renewal fails, and the feed tries again on its backoff
- [ ] Logging policy: the log names the problem and no address

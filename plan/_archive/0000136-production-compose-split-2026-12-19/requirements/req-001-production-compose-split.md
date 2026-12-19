---
title: "Requirement: REQ-001 - Production Compose without development services"
summary: "The production command starts no Keycloak and stops when a setting is missing."
status: "active"
version: "0.24.88"
---
# Requirement: REQ-001 - Production Compose without development services

**Feature:** 0000136-production-compose-split
**Source:** US-001
**Priority:** must-have

## User Story

As an operator, I want the production command to refuse development defaults, so that nobody can sign in with a published password.

## Functional Requirements
- Component: production override and e2e (ADR-0152).
- The merged production result holds no `keycloak` service and no dependency on it.
- Compose stops and names the setting when any required one is missing.
- The merged result holds no development default, test realm, or `localhost` issuer.

## Acceptance Criteria
- [ ] AC-1: No development service
  - Given the base file and the production override
  - When Compose merges them
  - Then the result holds no `keycloak` service
  - And the sync server waits for the database only
- [ ] AC-2: Required settings
  - Given the production command with one setting missing
  - When Compose reads the files
  - Then Compose stops and names that setting
- [ ] AC-3: No default secret
  - Given the production command with every setting
  - When Compose merges the files
  - Then the result holds the given values and none of the development defaults

## Dependencies
- ADR-0013, ADR-0046

## Input Validation

- [ ] Input source: environment variables of the Compose command
- [ ] Allowed character pattern: any value that Compose accepts
- [ ] maximum length: none
- [ ] Failure behaviour: Compose stops and names the missing setting
- [ ] Logging policy: Compose prints the name and never the value

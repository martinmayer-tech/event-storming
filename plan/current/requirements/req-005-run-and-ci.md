---
title: "Requirement: REQ-005 - Run and CI"
summary: "One-command local run and CI checks on each pull request."
status: "active"
version: "0.1.0"
---
# Requirement: REQ-005 - Run and CI

**Feature:** 0000001-walking-skeleton
**Source:** US-005
**Priority:** must-have

## User Story

As a developer, I start the stack with one command and get CI checks on each pull request, so that main stays green.

## Functional Requirements
- `docker compose up --build` starts `sync-server` on port 1234 and `canvas-web` on port 5173.
- A GitHub Actions workflow runs lint, type checks, unit, integration, and end-to-end tests on each pull request.
- The workflow also builds the Compose images.
- The README states the one-command run.

## Acceptance Criteria
- [ ] AC-1: Local run
  - Given Docker is running
  - When the developer runs `docker compose up --build`
  - Then `GET http://localhost:1234/health` returns 200 and `http://localhost:5173` serves the page
- [ ] AC-2: CI checks
  - Given a pull request
  - When the workflow runs
  - Then it runs lint, type checks, and every test suite, and fails if any fails

## Dependencies
- REQ-001 to REQ-004

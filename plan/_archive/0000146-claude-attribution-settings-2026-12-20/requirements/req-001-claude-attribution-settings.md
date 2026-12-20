---
title: "Requirement: REQ-001 - Agent attribution settings"
summary: "Agent commits pass the check with no manual step."
status: "active"
version: "0.24.98"
---
# Requirement: REQ-001 - Agent attribution settings

**Feature:** 0000146-claude-attribution-settings
**Source:** US-001
**Priority:** must-have

## User Story

As a maintainer, I want the agent to leave out attribution lines, so that its commits pass the check.

## Functional Requirements
- The project settings turn off every attribution line.
- Git tracks `.claude/settings.json` only.

## Acceptance Criteria
- [ ] AC-1: the settings turn attribution off
  - Given a fresh clone
  - When Claude Code reads the project settings
  - Then it adds no commit line, no pull request line, and no session link
- [ ] AC-2: only that file enters Git
  - Given a local settings file in `.claude`
  - When Git lists the changes
  - Then Git tracks `settings.json` and ignores every other file of the folder

## Dependencies
- ADR-0158

## Input Validation

- [ ] Input source: project settings
- [ ] Allowed character pattern: JSON
- [ ] maximum length: not applicable
- [ ] Failure behaviour: none
- [ ] Logging policy: the file

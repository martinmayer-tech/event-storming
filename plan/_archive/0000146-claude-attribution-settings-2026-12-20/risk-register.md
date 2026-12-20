---
title: "Risk Register - Agent attribution settings"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.98"
---
# Risk Register - Agent attribution settings

**Feature:** 0000146-claude-attribution-settings
**Version:** 0.24.98

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Someone commits a local settings file | low | medium | Git ignores every other file in the folder, and a test proves it | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Claude Code keeps the names of its attribution settings. Likelihood medium. | The lines return, and the commit check refuses them. | open |

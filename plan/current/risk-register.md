---
title: "Risk Register - Long username kept"
summary: "Technical risks of the username rule change with their mitigations."
status: "active"
version: "0.24.53"
---
# Risk Register - Long username kept

**Feature:** 0000098-long-username-kept
**Version:** 0.24.53

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A long claim takes more memory per connection | low | low | The 8,192-character token cap bounds it | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No caller relies on a username of at most 255 units. Likelihood medium. | A caller gets a longer string | open |

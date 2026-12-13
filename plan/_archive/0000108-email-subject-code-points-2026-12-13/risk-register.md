---
title: "Risk Register - Email and subject code points"
summary: "Technical risks of the code point limit fix with their mitigations."
status: "active"
version: "0.24.63"
---
# Risk Register - Email and subject code points

**Feature:** 0000108-email-subject-code-points
**Version:** 0.24.63

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A long subject makes paths and tokens longer | low | low | The 8,192-character token cap still holds | open |
| R-002 | technical | The server stores a value the database refuses | low | medium | Both now count code points against the same limit | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No stored email or subject exceeds the code point limit. Likelihood medium. | None, since the database checks hold | open |

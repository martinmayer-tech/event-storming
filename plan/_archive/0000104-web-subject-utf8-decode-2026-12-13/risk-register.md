---
title: "Risk Register - Web subject UTF-8 decode"
summary: "Technical risks of the subject decode fix with their mitigations."
status: "active"
version: "0.24.59"
---
# Risk Register - Web subject UTF-8 decode

**Feature:** 0000104-web-subject-utf8-decode
**Version:** 0.24.59

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A payload holds bad UTF-8 | low | low | The decoder replaces bad bytes, and the length check still holds | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | No released user has a non-ASCII subject. Likelihood medium. | That user's next load starts without the old copy | open |

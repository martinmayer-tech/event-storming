---
title: "Risk Register - History catch-up upsert"
summary: "Technical risks of the catch-up merge with their mitigations."
status: "active"
version: "0.24.32"
---
# Risk Register - History catch-up upsert

**Feature:** 0000077-history-catch-up-upsert
**Version:** 0.24.32

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Id order moves a row that the old time sort placed elsewhere | low | low | The server and the older-page append already use id order | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The page holds the server's current version of each entry in it. Likelihood medium. | None, since the page is the server's answer | open |

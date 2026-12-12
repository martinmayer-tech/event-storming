---
title: "Risk Register - Tutorial progress rate limit"
summary: "Technical, operational, and security risks of the progress write limit with their mitigations."
status: "active"
version: "0.18.0"
---
# Risk Register - Tutorial progress rate limit

**Feature:** 0000035-tutorial-progress-rate-limit
**Version:** 0.18.0
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A member floods the database with progress writes | medium | medium | REQ-001 caps writes at 20 per 10 s per person and canvas | open |
| R-002 | technical | The limit refuses a fast learner and loses the latest step on the server | low | low | REQ-002 sends the latest record again after 10 s | open |
| R-003 | operational | The limiter map grows with every person and canvas | low | medium | The limiter drops a key with no write in its window | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | One sync-server process serves a canvas. Likelihood medium. | Each process allows 20 writes per 10 s | open |

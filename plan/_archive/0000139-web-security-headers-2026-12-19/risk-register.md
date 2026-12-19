---
title: "Risk Register - Browser security headers"
summary: "Risks of the change with their mitigations."
status: "active"
version: "0.24.91"
---
# Risk Register - Browser security headers

**Feature:** 0000139-web-security-headers
**Version:** 0.24.91

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | The policy blocks a part of the page in one browser | medium | high | The whole Playwright suite runs under the policy in three engines | open |
| R-002 | technical | The PixiJS replacement module slows the canvas | low | medium | The performance gate compares the head with the base commit | open |
| R-003 | technical | A provider with endpoints on other origins fails to sign in | medium | medium | `VITE_CONNECT_ORIGINS` adds origins, and the README names it | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | The identity provider serves all its endpoints from the origin of its issuer. Likelihood medium. | Sign-in fails for another provider, and `VITE_CONNECT_ORIGINS` then names the extra origins. | open |

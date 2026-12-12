---
title: "Risk Register - Sync server configuration in its manifest"
summary: "Technical risks of the configuration manifest with their mitigations."
status: "active"
version: "0.18.3"
---
# Risk Register - Sync server configuration in its manifest

**Feature:** 0000048-sync-server-config-manifest
**Version:** 0.18.3

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A new setting ships with no doc row | medium | low | The guard test fails until the manifest and the table name it. | open |
| R-002 | security | A secret value lands in the manifest | low | high | The manifest names `TURN_SECRET` only. The PR credential scan checks the diff. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Every read takes the form `env.NAME` or `env["NAME"]`. Likelihood medium. | The test misses a read in another form | open |

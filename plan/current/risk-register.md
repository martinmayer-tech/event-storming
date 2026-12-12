---
title: "Risk Register - Chat spec position race"
summary: "Technical risks of the chat spec fix with their mitigations."
status: "active"
version: "0.24.1"
---
# Risk Register - Chat spec position race

**Feature:** 0000051-chat-spec-position-race
**Version:** 0.24.1

**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Another spec pans before the scene starts | low | low | A grep for pan keys in `src/e2e/tests` finds only these two specs. | open |
| R-002 | technical | The scene never starts on a runner without WebGL | low | medium | The wait then fails and names **Reset view**, which points to the scene. | open |

## Assumptions

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | **Reset view** turns on in the render that sets the scene controls. Likelihood medium. | A pan could still drop, and the spec fails as before | open |

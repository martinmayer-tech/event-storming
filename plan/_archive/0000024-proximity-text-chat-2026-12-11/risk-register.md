---
title: "Risk Register - Proximity text chat"
summary: "Technical, operational, security, and compliance risks of proximity text chat with their mitigations."
status: "active"
version: "0.15.0"
---
# Risk Register - Proximity text chat

**Feature:** 0000024-proximity-text-chat
**Version:** 0.15.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | security | A member floods the canvas with messages and drowns the panel and memory | medium | medium | 10 messages per 10 s per actor and canvas, and the 200-message cap. A test sends 11 posts and expects 429. | open |
| R-002 | security | A person reads proximity as privacy and shares a secret with a near colleague | medium | medium | The panel note says every member can read chat. ADR-0035 records that proximity filters the view only. | open |
| R-003 | security | Chat text carries markup or control characters that break the page | low | high | React renders text nodes only. The server refuses control characters other than line break and tab. A test posts a NUL and expects 400. | open |
| R-004 | security | Chat text steers an MCP agent through prompt injection | medium | medium | `read_chat` results carry the UNTRUSTED note, as the sticky tools do. | open |
| R-005 | compliance | Chat text reaches a log or a disk | low | medium | The store lives in memory, and no log line holds text. A test scans logs for a sentinel text. | open |
| R-006 | technical | A client cursor from before a restart skips every new message | medium | low | An `after` above the latest `seq` counts as 0. A test reads with a large cursor. | open |
| R-007 | technical | A chat push to every browser slows the edit path on a busy canvas | low | medium | One stateless message per chat message, with no per-client query. The rate limit bounds the volume. | open |
| R-008 | technical | The new `viewCentre` on `SceneNavigation` breaks page tests that mock the scene | high | low | U3 adds `viewCentre` to each mock that the test impact scan names. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | A radius of 1,000 canvas units matches "near" on the board. Likelihood medium. | A later row tunes one constant | open |
| A-002 | Chat may end at a server restart. Likelihood medium. | A later row adds a table through an additive migration | open |

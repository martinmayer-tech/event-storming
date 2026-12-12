---
title: "Risk Register - MCP start timing"
summary: "Technical and operational risks of the MCP start order change with their mitigations."
status: "active"
version: "0.10.1"
---
# Risk Register - MCP start timing

**Feature:** 0000034-mcp-start-timing-flake
**Version:** 0.10.1
**Overall Risk Level:** low

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | Dynamic imports change the start order for a valid config | low | medium | The existing tool and token tests start the full server. REQ-001 AC-2 relies on them. | open |
| R-002 | operational | CI load still pushes a warm start past 2 s | low | medium | The error path loads only the config module, so less work runs before the exit | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | CPU load on the runner, more than the cold transform, caused the 2,023 ms. Likelihood medium. | The warm start alone fixes the flake, and the order change still speeds the error path | open |

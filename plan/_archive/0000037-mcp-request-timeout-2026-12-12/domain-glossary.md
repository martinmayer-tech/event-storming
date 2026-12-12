---
title: "Domain Glossary - MCP request timeout"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.16.2"
---
# Domain Glossary - MCP request timeout

**Feature:** 0000037-mcp-request-timeout
**Version:** 0.16.2

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Request time limit | The 30 s a REST call of the MCP API client may take, from the request to the end of the body (ADR-0051) | timeout | agent-mcp |
| `0 timeout` | The tool error for a call that passed the request time limit | none | agent-mcp |

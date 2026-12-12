---
title: "Domain Glossary - MCP start timing"
summary: "Definitions of domain terms used within this feature."
status: "active"
version: "0.10.1"
---
# Domain Glossary - MCP start timing

**Feature:** 0000034-mcp-start-timing-flake
**Version:** 0.10.1

## Terms

| Term | Definition | Aliases | Used In |
|------|-----------|---------|---------|
| Config error | A start whose environment fails `parseConfig`. The process writes one line and exits with code 1. | config failure | agent-mcp |
| Warm start | A start after an earlier start has filled the `tsx` transform cache | none | agent-mcp tests |
| Server modules | The modules `main.ts` needs only for a valid config: the MCP SDK transport, the API client, the logger, the server, and the token source | none | agent-mcp |

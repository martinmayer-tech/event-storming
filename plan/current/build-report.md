# Build report - 0000110-mcp-read-chat-pair-check

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 2.
  - Two ADR cites took table cells to 26 words, and the docs hook refused the commit. Avoidable: count a cell before adding a cite.
  - The ship check asked for an MCP guide edit after the tool change. Avoidable: list `docs/agent-mcp.md` in the docs unit when a tool changes.
- **Improvement suggestions:**
  - P1: name the MCP guide in the living docs unit for every agent-mcp tool change.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.

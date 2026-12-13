# Build report - 0000095-mcp-doc-tool-count

## Agent assessment

- **Parallelism:** one test unit, then the docs unit. The baseline ran during P0 to P2. The docs pass subagent ran while Playwright ran.
- **Self-corrections:** 1.
  - The first design cited ADR-0076 for the chat tools. ADR-0035 added them. Avoidable: grep the ADRs for the tool name first.
- **Improvement suggestions:**
  - P0: grep the ADRs for a name before citing one.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.

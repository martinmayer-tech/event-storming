# Build report - 0000117-mcp-feed-forbidden-ends-access

## Agent assessment

- **Parallelism:** one code unit, then the docs unit. The baseline ran during P0 to P2.
- **Self-corrections:** 3.
  - The ADR index row took the decisions index to 802 words. Avoidable: shorten titles before each row.
  - docs-check refused the change word "since". Avoidable: use "because".
  - The first two Playwright runs failed after a worker restart. A stale Vite server held port 5173, and Keycloak was down. Not avoidable from the code.
- **Improvement suggestions:**
  - P3: after a restart, check ports 1234 and 5173 and the Keycloak realm before Playwright.
- **Stops and rework:**
  - Stops: none.
  - Rework: none.
- **Inherited failures:** none.

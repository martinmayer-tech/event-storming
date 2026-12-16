# Baseline failures

Working-tree run at the branch point. The clean clone had no `node_modules`. No `TEST_DATABASE_URL`, so sync-server skipped its database tests.

- board-model: 270 passed
- sync-server: 317 passed, 71 skipped
- agent-mcp: passed. The run reached it after the new tests landed.
- canvas-web: 385 passed
- e2e: 74 passed

Inherited failures: none

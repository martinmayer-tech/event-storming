# Baseline failures

Working-tree run at the branch point. The clean clone had no `node_modules`. No `TEST_DATABASE_URL`, so sync-server skipped its database tests.

- board-model: 270 passed
- sync-server: 317 passed, 71 skipped
- agent-mcp: 134 passed
- canvas-web: 382 passed. The 3 failures came from the new RED test of this run.
- e2e: not reached, because pnpm stops at the first failing package.

Inherited failures: none

# Verification Report - 0000127-mcp-short-token-renewal

## Started

- No service. A probe script ran the real `createRefreshingTokenSource` with `pnpm exec tsx` from `src/agent-mcp`, against a stub provider.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: Short token | Probe: one renewal with `expires_in: 30`, then five `current()` calls | verified | The provider counted 1 POST. Before the fix it counted 6. |
| AC-2: Long token | Unit test with a 300 s token and a fake clock | verified | No request at 239 s, and one request at 241 s. |

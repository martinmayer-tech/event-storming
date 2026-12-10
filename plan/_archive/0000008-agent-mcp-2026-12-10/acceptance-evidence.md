---
title: "Acceptance Evidence - 0000008-agent-mcp"
summary: "Checks, security, execution, and docs results that support acceptance."
---
# Acceptance Evidence - 0000008-agent-mcp

**Decision:** accepted by the agent. All 12 criteria pass in the running software. No critical or high security finding exists.

## Checks

| Check | Result |
|-------|--------|
| Library audit | pass. `zod` is the preferred validation library. `@modelcontextprotocol/sdk` 1.32.2 is the official MCP SDK. No avoided library is installed. |
| Semantic coverage | pass. Each of the 12 criteria maps to a test named by its criterion. |
| Lint | pass |
| Typecheck | pass |
| Build | pass. The bin runs the TypeScript source through `tsx`, as the sync server does. |
| Tests in a clean clone with PostgreSQL | pass. 633 passed and 1 skipped before the P3 fix. |
| Tests after the P3 fix | pass. agent-mcp 62 of 62. The MCP browser spec passes. |
| `pnpm audit` | pass. No known vulnerabilities. |
| Archetype gates | pass. No gates installed. |
| Baseline | No new failing suite. The baseline lists no failures. |

The run took 1 rework cycle, on REQ-001. The config now refuses remote `http` and malformed tokens, and every tool carries MCP hints (security findings S-001, S-002, S-004).

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1 | `src/agent-mcp/test/sticky-tools.test.ts:17`, `:58` |
| REQ-001 AC-2 | `src/agent-mcp/test/sticky-tools.test.ts:86` |
| REQ-001 AC-3 | `src/agent-mcp/test/config.test.ts:60`, `:130`, `:138`, `:148` |
| REQ-002 AC-1 | `src/agent-mcp/test/canvas-file-tools.test.ts:38` |
| REQ-002 AC-2 | `src/agent-mcp/test/canvas-file-tools.test.ts:73` |
| REQ-002 AC-3 | `src/agent-mcp/test/canvas-file-tools.test.ts:87`, `:126` |
| REQ-003 AC-1 | `src/agent-mcp/test/changes-tool.test.ts:42` and `src/agent-mcp/test/change-feed.test.ts:235` |
| REQ-003 AC-2 | `src/agent-mcp/test/change-feed.test.ts:96` to `:372` |
| REQ-003 AC-3 | `src/agent-mcp/test/change-feed.test.ts:258`, `:276`, `:419`, and `src/agent-mcp/test/changes-tool.test.ts:87`, `:104` |
| REQ-004 AC-1 | `src/agent-mcp/test/bin.test.ts:46`, `:106` |
| REQ-004 AC-2 | `src/agent-mcp/test/docs.test.ts:35` to `:71` |
| REQ-004 AC-3 | `src/e2e/tests/agent-mcp.spec.ts:88` |

## Security

- No critical or high finding. The overall rating is medium.
- S-001 (medium) stays partly open. Sticky text reaches the model as data. Every tool that returns it now warns of it, and MCP hints mark the destructive tools.
- P3 fixed S-002 (medium). Plain `http` now works only to a loopback host.
- P3 fixed S-004 (low). A malformed token now gets `EVENT_STORMING_TOKEN is invalid`.
- The other low findings stay open for production:
  - S-003: reconnects have no jitter.
  - S-005: the refusal body has no size cap.
  - S-006 and S-007: redirects and the error text.
  - S-008: release age.
  - S-009: the token sits in the host config.

## Execution

- The agent started the sync server against PostgreSQL 16 and Keycloak 26.4. It drove the MCP server through its bin with the SDK stdio client.
- Every sticky tool worked. A Yjs client saw new stickies with p95 9.49 ms over 100 `add_sticky` calls.
- Viewer writes got `403 read-only`. Five bad inputs reached a counting proxy 0 times.
- Eight bad configurations exited with code 1 in under 380 ms. Stderr named only the variable. The token appeared 0 times in any output.
- Export and import round-tripped with `{imported 2, skipped 1}`. Bad files got `403` or `400 invalid-canvas-file`.
- After 1,005 events the feed returned sequences 6 to 1,005 with `gap` true. Reconnect waits ran 1, 2, 4, 8, 16, 30, and 30 s.
- Long polls returned 40 to 53 ms after a browser click. A revoked token gave `401 access-lost` and 0 reconnects in 5 s.
- A sticky from the agent showed in the browser in 37 ms. Stdout held only JSON-RPC lines.
- Observation: 100 back-to-back `add_sticky` calls gave a browser render p95 of 247 ms. With one call per render, p95 was 98 ms. The criterion measures with a Yjs client and passes.
- No criterion is not-verifiable.

## Search evidence

No report named a missing program.

## Docs edit pass

- The pass reviewed 19 changed docs in 1 cycle and made 6 edits in 4 files. It fixed 2 wrong facts.
- `prose-check.mjs` exited 0 on the changed docs. The P3 fix docs also pass.

---
title: "Discovery - 0000008-agent-mcp"
summary: "Raw findings before the self-check for the MCP server that agents use to reach a canvas."
---
# Discovery - 0000008-agent-mcp

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000007, 0000014, and 0000016 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `698348d` after PR #9 |
| Skills inbox | `empty` |
| Track | `full` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.7.0`. `versionPolicy` is `max-component-version`. `releaseSize` is `large`.
- Prior features built the shared canvas, sticky kinds, storage, sign-in, offline editing, and the agent API.
- Constraining ADRs:
  - ADR-0019: agent tokens bind one canvas to one role.
  - ADR-0020: the server checks every write against the sticky schema.
  - ADR-0021: the REST API and the event stream under `/api/v1`.
- The agent API answers on the sync server port. `docs/agent-api.md` and `src/sync-server/docs/openapi.yaml` describe it.
- The event stream takes the token in the `Authorization` header. A `?token=` query also works, but proxy logs could record it (S-007).
- `createSyncServer` in `src/sync-server/src/index.ts:180` starts a server in process. Tests in `src/e2e/perf/` already use it.
- `ws` 8.23.2 sits in the lockfile. Node is v22.23.5.
- Backlog: the agent discarded 0000013, because 0000007 shipped it. 0000015 stays open.
- Repo instructions: none. `ravintio-overrides/instructions/` does not exist.

## Spike: MCP SDK

- `@modelcontextprotocol/sdk` 1.32.2 is the official TypeScript SDK, under the MIT licence. Its maintainers released it on 2026-10-23.
- It accepts `zod` 3.25 or 4. The TypeScript library standards prefer `zod` for validation. `zod` 4.6.7 is current.
- A scratch server registered a tool with a `zod` input schema. An in-memory client listed it with a JSON Schema that holds `maxLength: 500`.
- A valid call returned text and structured content. A 600-character text returned `isError` with an input validation message.
- A round trip in memory took 4.64 ms. `npm audit --omit=dev` found 0 vulnerabilities in the SDK tree.
- The SDK pulls in `express`, `hono`, and `ajv` for its HTTP transports. A stdio server does not load them.

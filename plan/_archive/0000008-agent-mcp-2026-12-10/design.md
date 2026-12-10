# Design - 0000008-agent-mcp

## Feature
- Problem: the north star asks for an MCP server for agents. Agents in MCP hosts can reach a canvas today only through custom HTTP code.
- Adoption mode: standard-iterative (signal: archives of 0000001 to 0000007, 0000014, and 0000016)
- Feature ID: 0000008-agent-mcp
- Discovery: see `plan/current/discovery.md`
- Version: 0.8.0 (minor bump from 0.7.0, new component)

## Product Layer
- User stories:
  - US-001: As an agent, I list, read, add, edit, move, re-kind, and delete stickies through MCP tools. I then need no HTTP code of my own.
  - US-002: As an agent, I export and import a canvas file through MCP tools
  - US-003: As an agent, I read the sticky changes since my last call, so that I react while humans edit
  - US-004: As an agent developer, I start the server with one command and wire it into an MCP host from one page
- Acceptance criteria confirmed: 4 stories at brief level. P1 expands each story.
- Constraints: ADR-0019, ADR-0020, ADR-0021
- Integrations: the agent REST API and the event stream of 0.7.0

## Architecture Layer
- Latency target: a sticky that an MCP tool adds reaches a connected browser with p95 below 200 ms on a local run. The spike measured 4.64 ms for an in-memory MCP round trip.
- Availability target: the server reconnects a lost event stream with backoff from 1 s to 30 s. It stops reconnecting after a 4401 close.
- Scalability target: one process serves one canvas. The change buffer holds at most 1,000 events.
- Security:
  - The server reads the token from `EVENT_STORMING_TOKEN` and sends it only in the `Authorization` header.
  - It never writes the token to stdout, stderr, or a tool result. Error text from the API passes through as its error code only.
  - It calls only the `/api/v1` routes of `src/sync-server/docs/openapi.yaml`.
  - `zod` schemas check every tool input before a call leaves the process. The sync server checks it again (ADR-0020).
  - Data classification: internal. The token is secret.
- Data privacy: no new personal data. Stream events carry actor ids, as in 0.7.0.
- Observability: the server logs to stderr only, because stdout carries the protocol. Logs name the canvas and the error code, never the token.
- Cost boundary: not constrained

## Engineering Layer
- Stack: TypeScript on Node 22, `@modelcontextprotocol/sdk` 1.32.2, `zod` 4.6.7, `ws` 8.23.2 / Vitest, Playwright / GitHub Actions
- Build target: docker
- Components:
  - agent-mcp: new. A stdio MCP server with 8 tools: `list_stickies`, `get_sticky`, `add_sticky`, `update_sticky`, `delete_sticky`, `export_canvas`, `import_canvas`, and `get_changes`.
  - e2e: a browser test in which an MCP agent and a person edit one canvas
- Dependency order: agent-mcp, then e2e.
- Data ownership: agent-mcp owns no stored data. sync-server keeps every canvas and token.
- Deployment: a workspace package with the bin `event-storming-mcp`. No change to Compose. CI runs its tests in the existing jobs.
- API versioning: the MCP server reports version 0.8.0 and calls the `/api/v1` routes. Tool names and inputs follow semantic versioning with the package.

## Component Paths
- src/agent-mcp/
- src/e2e/
- docs/
- .github/workflows/
- pnpm-lock.yaml
- pnpm-workspace.yaml
- package.json
- product.yml
- README.md

## Scope
- In:
  - A stdio MCP server with tools for every sticky action, canvas export and import, and a change feed
  - Configuration through `EVENT_STORMING_URL`, `EVENT_STORMING_CANVAS`, and `EVENT_STORMING_TOKEN`
  - Tool errors that carry the API's error code
  - A setup page `docs/agent-mcp.md`, component docs, and a README section
- Out: an MCP transport over HTTP, token management through MCP, and presence and history marks (row 0000009)
- Deferred: MCP resource subscriptions for canvas changes. The change feed tool covers the need, and many hosts do not support subscriptions yet.

## Assumptions
- MCP hosts start the server as a child process with environment variables - impact if wrong: a later row adds an HTTP transport
- One canvas per process meets agent needs, as one token binds one canvas - impact if wrong: a later row adds a canvas argument per tool

## Risks
- The SDK pulls `express` and `hono` into the install for transports this server does not use: likelihood high, impact low. Mitigation: `pnpm audit` gates the release, and stdio never loads them.
- A long change feed outgrows memory: likelihood low, impact low. Mitigation: the buffer caps at 1,000 events and reports a gap.
- An MCP host logs tool results that hold canvas text: likelihood medium, impact low. Mitigation: results hold only canvas data the token may read.

## Dependencies
- Upstream: rows 0000001 to 0000007
- Downstream: row 0000009 reads the actor marks that MCP writes produce
- Approved dependencies: `@modelcontextprotocol/sdk` 1.32.2 and `zod` 4.6.7 for agent-mcp. `ws` 8.23.2 and `@types/ws` 8.18.2 already sit in the lockfile.

## Active Skills
None

## Skill Map
| Requirement | Best-fit Skill | Rationale |
|-------------|----------------|-----------|
| REQ-001 - mcp-sticky-tools | ravintio-implement | Tools over the sticky REST routes, with the shared client and configuration |
| REQ-002 - mcp-canvas-file-tools | ravintio-implement | Export and import tools |
| REQ-003 - mcp-change-feed | ravintio-implement | Event stream client and a bounded buffer behind `get_changes` |
| REQ-004 - mcp-setup-docs | ravintio-implement | Setup page, bin, README, and the browser test |

## Repo Instructions
None

## Confirmation
Agent confirmed against plan/north-star.md: yes // Date and Time confirmed: 10 Dec 2026 @ 04:24 AM UTC

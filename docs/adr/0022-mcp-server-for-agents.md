---
title: "ADR 0022: MCP server for agents"
summary: "A new agent-mcp component serves 8 MCP tools over stdio with the official SDK 1.32.2. It wraps the 0.7.0 agent REST API and event stream for one canvas per process, and a get_changes tool reads a bounded change buffer."
status: "accepted"
component: "agent-mcp"
version: "0.8.0"
---
# ADR-0022 - MCP server for agents

**Feature:** 0000008-agent-mcp
**Component:** agent-mcp
**Decided by:** agent
**Date:** 2026-12-10T04:30:00Z

## Context

The north star asks for an MCP server for agents. Agents in MCP hosts reach a canvas today only through custom HTTP code.

Release 0.7.0 serves the sticky, export, and import routes and a JSON event stream under `/api/v1` (ADR-0021). An agent token binds one canvas to one role (ADR-0019).

The P0 spike found these facts:

- `@modelcontextprotocol/sdk` 1.32.2 is the official TypeScript SDK, under the MIT licence.
- It accepts `zod` 4. A tool with a `zod` input schema listed a JSON Schema that held `maxLength: 500`.
- A round trip in memory took 4.64 ms.
- The SDK pulls in `express`, `hono`, and `ajv` for its HTTP transports. A stdio server does not load them.

## Decision

### Component and transport

- A new workspace package `@event-storming/agent-mcp` sits at `src/agent-mcp`, version 0.8.0.
- Its bin `event-storming-mcp` serves MCP over stdio only.
- `@modelcontextprotocol/sdk` 1.32.2 runs the protocol. `zod` 4.6.7 defines the tool inputs. `ws` 8.23.2 reads the event stream.
- Stdout carries the protocol only. The server logs to stderr.

### Configuration

- `EVENT_STORMING_URL` names the sync server, with the default `http://localhost:1234`. Plain `http` works only to a loopback host, so the token never crosses a network in clear text.
- `EVENT_STORMING_CANVAS` names one canvas and must match `^[a-z0-9-]{1,64}$`.
- `EVENT_STORMING_TOKEN` holds the agent or OIDC token. It must be visible ASCII with no space, because it travels in a header.
- A missing or bad value stops the process with exit code 1. The stderr line names the variable, never the value.
- One process serves one canvas.

### Tools

- `list_stickies`, `get_sticky`, `add_sticky`, `update_sticky`, and `delete_sticky` call the sticky routes.
- `export_canvas` and `import_canvas` call the export and import routes.
- `get_changes` reads the change buffer.
- Tool inputs mirror the board-model limits: text of 0 to 500 characters, finite x and y, and one of the 8 kinds.
- A result carries the API JSON as structured content plus a text copy.
- A failed call returns `isError` true with the text `{status} {error code}`, such as `403 read-only`.
- The server calls only the `/api/v1` routes of `src/sync-server/docs/openapi.yaml`.

### Change feed

- The process opens the event stream at start, with the token in the `Authorization` header.
- Each event gets a sequence number. The buffer holds at most 1,000 events and drops the oldest first.
- `get_changes` takes `{ after?, waitMs? }` and returns `{ events, cursor, gap }`. `waitMs` runs from 0 to 30,000 ms.
- `gap` reads true when the buffer dropped events after `after`, or the stream reconnected at a sequence at or above `after`.
- A lost stream reconnects with backoff from 1 s, doubling to 30 s.
- A 4401 close stops reconnects. The next `get_changes` returns `401 access-lost`. A refused upgrade with 401 `invalid-token` gives the same error.
- The feed leaves out the snapshot message. Sequence numbers start at 1.
- An omitted `after` reads as 0. An `after` above the highest sequence returns `gap: true`.
- A stream message that fails to parse goes to stderr as `bad-message`.

### Other details

- A network failure returns the tool error `0 unreachable`.
- An error answer with no `error` field returns `{status} unknown-error`. A success answer that is not JSON returns `{status} invalid-response`.
- An unexpected exception in a tool returns `0 internal-error`.
- `import_canvas` refuses a file over 5 MiB as JSON text with `0 file-too-large`, before any request.
- The server reports the name `event-storming` to the MCP host.
- The bin `event-storming-mcp` loads `tsx` and runs `src/main.ts`, as the sync server does. `board-model` exports TypeScript source, so a plain `tsc` build would not run under Node.

## Alternatives Considered

Transport:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| stdio (chosen) | Every MCP host supports it. The host owns the process and its environment. No port and no second auth layer. | One process per host session | Smallest surface that meets US-001 to US-004 |
| Streamable HTTP | One server for many agents. Remote hosts can reach it. | Needs its own auth, origin check, and port. Loads `express` or `hono`. | The design puts it out of scope. A later row can add it. |

Protocol layer:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Official SDK 1.32.2 (chosen) | Tracks the MCP spec. Converts `zod` schemas to JSON Schema. MIT licence. | Pulls HTTP transport packages into the install | Spec drift costs more than a wider install |
| Hand-rolled JSON-RPC | No new dependency | Must track each spec revision, capability negotiation, and schema output by hand | High upkeep for no user gain |

Change delivery:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `get_changes` tool with a cursor (chosen) | Works in every host that calls tools. The agent controls the pace. | The agent must poll or long-poll | Covers US-003 in every host |
| Resource subscriptions | Push model that the spec defines | Many hosts do not support subscriptions yet. The agent still reads each resource. | Deferred until host support grows |

Canvas binding:

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One canvas per process (chosen) | Matches one token per canvas (ADR-0019). Tools stay small. One event stream per process. | A second canvas needs a second process | Fits the token model |
| A canvas argument on each tool | One process for many canvases | Needs a token per canvas and a stream per canvas. The agent can pick a canvas its token cannot reach. | Adds config and failure modes with no current need |

## Affected Components

| Component | Impact |
|-----------|--------|
| agent-mcp | New component with the stdio server, the API client, and the change buffer |
| board-model | Supplies the sticky kinds and limits to the tool schemas |
| sync-server | No change. Serves the `/api/v1` routes and the event stream. |
| e2e | Tests an MCP agent and a browser that edit one canvas |

## Consequences

**Positive:**
- An agent in any MCP host reads and writes a canvas with no HTTP code of its own.
- Writes still pass through the sync server check (ADR-0020) and carry the agent actor.
- The change feed lets an agent react while humans edit.

**Negative:**
- The install grows with the SDK and its HTTP transport packages.
- Each canvas needs its own process and token.
- An agent must poll `get_changes`, as no push reaches the host.

**Risks:**
- Prompt-injected sticky text can steer an agent. Tool descriptions mark sticky text as untrusted data. MCP hints mark the read-only and destructive tools, so a host can ask before a destructive call.
- A stray write to stdout breaks the protocol. A test checks every stdout line.
- The tool schemas can drift from `openapi.yaml`. Integration tests run every tool against a real sync server.

## Related ADRs

- ADR-0012 - depends-on
- ADR-0019 - depends-on
- ADR-0020 - depends-on
- ADR-0021 - depends-on

## Revision

**Date:** 2026-12-10
**Feature:** 0000020-long-poll-early-wake

Under ADR-0030, a `get_changes` wait with no event lasts at least `waitMs` on the `performance.now()` clock.

## Revision

**Date:** 2026-12-11
**Feature:** 0000023-mcp-token-renewal

ADR-0034 adds optional token renewal. With a refresh token, the process renews an OpenID Connect access token instead of losing access at expiry.

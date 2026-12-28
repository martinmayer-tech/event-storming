---
title: "ADR 0196: The MCP server takes the web address"
summary: "The web app serves a public discovery file that names its sync server. The MCP server takes the web or sync address, with or without a scheme, and finds the sync server at start."
status: "accepted"
component: "agent-mcp"
version: "0.1.0"
---
# ADR-0196 - The MCP server takes the web address

**Decided by:** the human asked on 2026-12-28 to configure the MCP server with the web address, with or without `https://`. The coordinator chose the web address over a new `api.` name, as that needs a DNS record. The agent chose the design.
**Date:** 2026-12-28

## Context

ADR-0194 told people to set `EVENT_STORMING_URL` to the sync server, `https://sync.` plus the app's domain. People know the web address from their browser, not the sync address. The web app already knows its sync server from its build settings.

## Decision

- The web app serves `/.well-known/event-storming.json` with `service`, `apiVersion` `v1`, `apiUrl`, and `syncUrl`. The values come from `VITE_SYNC_URL` and `VITE_API_URL`, as the page uses them. The file holds no secret and caches for 300 seconds.
- The image build writes an nginx location block for the file, as it writes the security headers of ADR-0155. The block sends `application/json` and the policy headers. With no `VITE_SYNC_URL`, the block names the request host on port 1234, as the page does.
- A Vite plugin serves the same file from the dev and preview servers. Preview adds the policy headers, and dev sends none, as ADR-0155 decided.
- `EVENT_STORMING_URL` takes an address with no scheme. A bare `localhost`, `127.0.0.1`, or `[::1]` means `http`, and any other bare host means `https`. An explicit `http://` stays refused for a public host. Spaces and trailing slashes go.
- At start the MCP server finds the sync server in this order. It exits with code 1 and names each address it tried when all steps fail.
  1. The address itself, if its `/health` route answers `{"status":"ok"}`. A web host answers every path with its page, so a 200 alone does not count.
  2. The `apiUrl` in the address's discovery file, if the URL passes the setting rules and its health route answers.
  3. `sync.` plus the host, if its health route answers.
- A discovery file may name only the same host or a subdomain of it. This rule is stricter than the registrable domain, and it needs no public suffix list. It matches the layout of `deploy/server/Caddyfile`.
- The discovery and health requests carry no token, no cookie, and follow no redirect, as discovery does in ADR-0156. The resolver never receives the token.

## Alternatives

- An `api.` name for the REST routes would need a new DNS record and certificate on every server.
- Trying `sync.` plus the host alone would fail for any server laid out another way. The discovery file states the truth, and the `sync.` guess stays as a fallback.
- A registrable-domain check would need the public suffix list as a new dependency. Same host or subdomain covers the shipped layout. Another layout can still name the sync address directly.

## Consequences

- People paste the web address from their browser, with or without `https://`.
- A `sync.` address still works, so existing configs need no change.
- The MCP server makes up to four plain requests at start. A server that cannot reach any of them now stops at start instead of failing each tool call.

---
title: "ADR 0157: Event stream token in headers only"
summary: "The event stream takes its token from the Authorization header or a WebSocket subprotocol, and ignores the URL."
status: "accepted"
component: "sync-server"
version: "0.1.0"
---
# ADR-0157 - Event stream token in headers only

**Feature:** 0000141-event-stream-url-token
**Decided by:** agent
**Date:** 2026-12-19T23:34:56Z

## Context

ADR-0021 accepted `?token=` for clients that cannot set a header. Proxies often log URLs, so a token could stay in a log for as long as the log lives.

## Decision

- The event stream ignores the query string.
- It reads `Authorization: Bearer`, or else the subprotocol `bearer.{token}`.
- Such a client also offers `event-storming.v1`. The server picks that name, so no answer holds the token.
- A token in the URL gets 401 `invalid-token`, as a missing token does.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Keep `?token=` with a warning | No client changes | The token still reaches logs | The guide already held the warning |
| A one-time ticket in the URL | Safe in a log | A new route and a store of tickets | The header needs neither |
| The header only | Smallest change | No browser page could open the stream | Browser pages had a way before |

## Consequences

**Positive:**
- No route of the server takes a token from a URL.

**Negative:**
- A client that used `?token=` must change.

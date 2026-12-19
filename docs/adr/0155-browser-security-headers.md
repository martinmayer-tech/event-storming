---
title: "ADR 0155: Browser security headers"
summary: "The page sends a strict Content Security Policy that the build derives from its settings."
status: "proposed"
component: "canvas-web"
version: "0.1.0"
---
# ADR-0155 - Browser security headers

**Feature:** 0000139-web-security-headers
**Decided by:** agent
**Date:** 2026-12-19T22:54:36Z

## Context

The page sent no security header, and its access token sits in session storage. The addresses of the sync server and the identity provider change with each deployment, so a fixed policy cannot work.

## Decision

- `src/canvas-web/securityHeaders.ts` builds the headers from the same build settings as the page.
- The image build writes them to an nginx file. `vite preview` sends the same headers, and the browser tests run on it.
- Scripts and styles come from the page origin only. The page imports `pixi.js/unsafe-eval`, so it needs no `eval`.
- `VITE_CONNECT_ORIGINS` adds origins for a provider that spreads its endpoints.
- With no sync URL, the policy allows port 1234 on `localhost` and `127.0.0.1`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Headers in the reverse proxy | No build step | Each operator writes a policy by hand | The build already knows the addresses |
| A `meta` tag in the page | Works on any host | Cannot forbid framing | nginx already serves the page |
| Allow `unsafe-eval` | No PixiJS module | An injected string could run as code | PixiJS offers a replacement |

## Consequences

**Positive:**
- An injected script cannot run inline, and it cannot send the token to another server.

**Negative:**
- A changed address needs a new build, as it already did.
- The Vite dev server sends no policy, because it needs inline scripts.

---
title: "ADR 0151: Limits for signed-in users"
summary: "A canvas holds 20,000 stickies, a person owns 500 canvases, and a caller makes 300 REST calls in 10 s."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0151 - Limits for signed-in users

**Feature:** 0000135-signed-in-user-limits
**Decided by:** agent
**Date:** 2026-12-19T21:12:30Z

## Context

A signed-in person could grow a canvas, claim canvases, and call the REST API without limit. Each REST write copies the whole canvas, so a large one slows every canvas on the process.

## Decision

- A canvas holds at most 20,000 stickies, ten times the workshop target. An import that ADR-0112 allows still fits.
- `addSticky` and `importCanvas` check the cap first, so a well-behaved client never sends a refused update.
- The update check refuses an update that grows a canvas past the cap. Edits and deletes pass.
- One person owns at most 500 canvases. A lock per owner orders claims in PostgreSQL.
- One caller makes at most 300 REST calls in 10 s, and 100 of them may write. Memory holds the counts.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| A setting for each limit | Operators can tune it | More settings to document and test | No operator needs it yet |
| A byte cap on the stored canvas | Covers deleted stickies too | A real canvas could lock for good | A person cannot shrink the stored state |
| A limit in the reverse proxy only | No code | It sees addresses, not people | People in one room share an address |

## Consequences

**Positive:**
- One person can no longer slow the server without limit.

**Negative:**
- Each server process counts calls on its own.
- Deleted stickies still leave small records that no cap counts.

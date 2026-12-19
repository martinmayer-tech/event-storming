---
title: "ADR 0149: REST access recheck"
summary: "A REST write checks the caller and role again after its body arrives, right before the change."
status: "proposed"
component: "sync-server"
version: "0.1.0"
---
# ADR-0149 - REST access recheck

**Feature:** 0000133-rest-access-recheck
**Decided by:** agent
**Date:** 2026-12-19T19:49:34Z

## Context

The canvas routes check the token and role, then await the body and the direct connection. An owner can remove the caller during that wait. The write then landed, although the document sync path closes such a connection at once.

## Decision

- `write()` runs the full access check again after the direct connection opens. No await follows it before the change.
- Chat and progress writes run the check after the body arrives.
- The second check gives the same answers as the first.
- The owner routes keep one check, because a canvas has one owner for life.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Compare the access version | No store read | It lives in one process and starts at 0 on each restart | The store is the source of truth |
| Read the body before the first check | One check only | A stranger could make the server read 5 MiB | Refusal must stay cheap |
| A short request timeout | Small change | It narrows the gap and does not close it | A slow link still needs time for an import |

## Consequences

**Positive:**
- A removed person or a revoked token cannot finish a pending write.

**Negative:**
- Each write costs up to three more short store reads.

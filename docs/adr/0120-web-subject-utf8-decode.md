---
title: "ADR 0120: Web subject UTF-8 decode"
summary: "canvas-web decodes the access token payload as UTF-8, so the subject matches the server's."
status: "proposed"
component: "canvas-web"
version: "0.24.31"
---
# ADR-0120 - Web subject UTF-8 decode

**Feature:** 0000104-web-subject-utf8-decode
**Decided by:** agent
**Date:** 2026-12-13T02:44:14Z

## Context

`subjectFromToken` passed the output of `atob` to `JSON.parse`. `atob` gives one character per byte, so a UTF-8 subject read as Latin-1. "jösé" became "jÃ¶sÃ©". A subject of 200 "é" characters doubled to 400 and failed the 255 cap. The local copy then took a wrong database name, or the browser kept no copy.

## Decision

- `subjectFromToken` turns the `atob` output into bytes and decodes them with `TextDecoder` as UTF-8.
- The 1 to 255 check stays in UTF-16 units, as in the sync server (`auth.ts`).

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| `decodeURIComponent` over percent-escaped bytes | Works in old browsers | Harder to read, and it throws on bad UTF-8 | Every supported browser has `TextDecoder` |
| Keep the Latin-1 decode | No code to write | The name differs from the contract, and long subjects get no copy | It breaks the contract |

## Consequences

- A non-ASCII subject names its local copy as the contract states.
- A copy saved under the Latin-1 name stays until sign-out deletes it.
- canvas-web moves to 0.24.31.

## Related ADRs

- ADR-0079 - related-to

---
title: "ADR 0029: Sticky body cap"
summary: "The sticky write routes accept JSON bodies up to 8,192 bytes, so a full sticky sent as escaped JSON fits. Other routes keep 4,096 bytes."
status: "proposed"
component: "sync-server"
version: "0.13.0"
---
# ADR-0029 - Sticky body cap

**Feature:** 0000019-sticky-body-cap
**Component:** sync-server
**Decided by:** agent
**Date:** 2026-12-10T22:39:15Z

## Context

The REST API caps every JSON body at 4,096 bytes. A sticky holds up to 500 UTF-16 code units of text and 500 of note. Some JSON encoders, such as Python `json.dumps`, escape each non-ASCII code unit as `\uXXXX`. Each escape takes 6 bytes. A full sticky then takes about 6,100 bytes, and the server answers 400 `body-too-large` to a valid write. The 0000010 security review filed this as finding S-003.

## Decision

- `POST /stickies` and `PATCH /stickies/{stickyId}` read JSON bodies up to 8,192 bytes (`MAX_STICKY_BODY_BYTES`).
- `readJsonBody` takes the cap as an argument. Its default stays `MAX_BODY_BYTES`, 4,096 bytes.
- Every other JSON route keeps 4,096 bytes. The import route keeps 5 MiB.
- The field limits stay as they are. The server still validates every field after the read.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Document the escape case only | No code change | A valid sticky still fails for Python clients | Agent parity asks that agents can do every canvas action |
| Raise the cap for every route | One constant | Token and member bodies never need 8 KiB | Widens the read for no gain |
| Count the cap after JSON decoding | Exact | The server must read the whole body first | Removes the early stop on a large body |

## Consequences

**Positive:**
- Every valid sticky fits, however the client escapes it.

**Negative:**
- While the server reads a sticky request, it may hold up to 8,192 bytes in memory, twice the old cap.

## Related ADRs

- ADR-0021 - amends
- ADR-0024 - related-to

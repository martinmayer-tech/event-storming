---
title: "ADR 0144: Id counter floor"
summary: "A reservation starts above the highest id in use, whatever the counter reads."
status: "proposed"
component: "ravintio-north-star"
version: "0.1.0"
---
# ADR-0144 - Id counter floor

**Feature:** 0000129-backlog-id-counter-check
**Decided by:** agent
**Date:** 2026-12-18T01:12:09Z

## Context

On 2026-12-16 the counter read 0000043 while shipped ids reached 0000127. `reserve-id.mjs` trusted it. It also missed roadmap ids, because it looks for a `plan/roadmap` folder and this repo keeps `plan/roadmap.md`.

## Decision

- Each reservation computes the highest id in use. If the counter is at or below it, the reservation starts at that id plus one and says so on stderr.
- The scan also reads feature ids from `plan/roadmap.md` rows.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Fail on a low counter | The agent sees the fault | Each run stops for a fix the script can make | The fix is safe, since ids only grow |
| A CI check only | No script change | A spent id lands before CI runs | Too late |

## Consequences

**Positive:**
- No reservation returns a spent id.

**Negative:**
- Each reservation reads the plan folders.

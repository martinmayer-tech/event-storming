---
title: "ADR 0148: Tenth goal roadmap order"
summary: "The agent fixes the four medium findings first, then the five low ones, one row for each finding."
status: "accepted"
component: "roadmap"
version: "0.1.0"
---
# ADR-0148 - Tenth goal roadmap order

**Feature:** roadmap
**Decided by:** agent
**Date:** 2026-12-19T19:47:04Z

## Context

The human set a tenth goal on 2026-12-19. It fixes the nine findings of a security scan. The backlog holds one entry for each finding.

## Decision

- Each backlog entry becomes one roadmap row and keeps its id.
- The four medium findings run first, then the five low ones.
- The Compose split (0000136) runs before the coturn upgrade (0000137), because both edit the Compose files.
- The nginx upgrade (0000138) runs before the security headers (0000139), because both change the web image.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| One row for all nine | One CI run | A fault in one fix reverts them all | Each fix must ship and revert alone |
| Merge the two image upgrades | One CI run fewer | A voice fault would hold back the nginx fix | The images share no code |

## Consequences

**Positive:**
- Each fix ships and reverts alone.

**Negative:**
- Nine rows need nine CI runs.

---
title: "Security Report - 0000068-reinvite-keeps-streams"
summary: "Security review of the close cause and the same-role re-invite."
---
# Security Report - 0000068-reinvite-keeps-streams

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A demoted member keeps an open event stream. Every role may read the stream, so the stream grants nothing new. | `src/sync-server/src/events.ts` | Low | Accepted (ADR-0084). |

## Areas checked

- Injection points: none. The new outcome adds no input.
- Credential handling: unchanged. The probe printed no token.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The 200 body is the same member body as before.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Removal still closes the stream with 4401, as `test/events.test.ts:458` and the probe show.
- R-002: accepted, as ADR-0084 states.

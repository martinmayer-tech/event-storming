---
title: "Security Report - 0000053-voice-rejoin-after-reconnect"
summary: "Security review of the voice rejoin after reconnect fix."
---
# Security Report - 0000053-voice-rejoin-after-reconnect

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. The rejoin sends the same `voice-join` message, and the server still checks the roster for each signal. | `src/canvas-web/src/voice.ts:376` | Low | Not applicable |

## Areas checked

- Injection points: none new. Roster pushes still pass `parseStatelessMessage`.
- Credential handling: unchanged.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: improved. The microphone stops once the session stops.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. A roster with the same `self` keeps each link, as `voice-manager.test.ts:431` shows.
- R-002: open. A full room answers the rejoin with `voice-full`, which the panel shows.

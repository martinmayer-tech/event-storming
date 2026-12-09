---
title: "Security Report - 0000001-walking-skeleton"
summary: "Security review of the walking skeleton."
---
# Security Report - Walking skeleton

**Feature:** 0000001-walking-skeleton
**Version:** 0.1.0

## Summary

**Overall Risk Assessment:** medium
**Components Reviewed:** board-model, sync-server, canvas-web, Compose, CI workflow
**Review Scope:** all

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | auth | sync-server | `src/sync-server/src/index.ts` has no sign-in. Anyone who reaches port 1234 reads and writes any canvas. | Compose binds ports to 127.0.0.1. Roadmap row 0000005 adds OIDC and access control. | mitigated for local runs |
| S-002 | medium | auth | sync-server | The server accepts WebSocket upgrades from any `Origin`, so a hostile page can reach a local server | Backlog 0000012 adds an origin allowlist | open |
| S-003 | medium | injection | sync-server | The server stores any Yjs update. Text and coordinate checks run on the client only. | Backlog 0000013 adds server-side schema checks | open |
| S-004 | low | config | sync-server | Large messages could exhaust memory | `maxPayload` of 1 MiB. A 2 MiB message closed with code 1009. | mitigated |
| S-005 | low | data-exposure | sync-server | Logs could echo hostile canvas ids | The log truncates ids to 64 characters and writes JSON-escaped lines | mitigated |
| S-006 | informational | injection | canvas-web | Sticky text reaches the DOM and the canvas | React escapes text, and PixiJS draws glyphs. No `innerHTML` use. | mitigated |
| S-007 | low | config | canvas-web | The nginx image runs its master process as root | Move to an unprivileged nginx image before a shared deployment | accepted |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| All workspace packages | lockfile | none (`pnpm audit`) | none | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Unauthorised edit | Network client on port 1234 | sync-server | low | medium | Loopback-only ports | Auth in row 5 |
| Cross-site WebSocket use | Hostile web page in the user's browser | sync-server | low | medium | none | Backlog 0000012 |
| Malformed document state | Modified client | sync-server | low | medium | 1 MiB cap | Backlog 0000013 |

## Recommendations

1. Add OIDC sign-in and per-canvas access control (row 5).
2. Add the origin allowlist (backlog 0000012).
3. Validate document updates on the server (backlog 0000013).

No critical or high finding is open.

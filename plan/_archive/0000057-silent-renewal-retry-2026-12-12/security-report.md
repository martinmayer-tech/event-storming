---
title: "Security Report - 0000057-silent-renewal-retry"
summary: "Security review of the silent renewal retry fix."
---
# Security Report - 0000057-silent-renewal-retry

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A renewal failure that carries no session-ending code keeps the canvas open on the page. | `src/canvas-web/src/session.ts:603` | Low | Mitigated. The sync server checks each token, so the page syncs nothing without a valid one. |
| An identity provider that answers a dead session with a network error leaves the page retrying. | `src/canvas-web/src/auth.ts:66` | Low | Mitigated. The status reads "Offline", and the retry runs at most once per 30 s. |

## Areas checked

- Injection points: none. `endsSession` compares the OAuth code against a fixed set.
- Credential handling: unchanged. Tokens stay in session storage through `oidc-client-ts`.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated by the 30 s cap and the "Offline" status.
- R-002: mitigated. The four session-ending codes still stop the session, and the server checks every token.

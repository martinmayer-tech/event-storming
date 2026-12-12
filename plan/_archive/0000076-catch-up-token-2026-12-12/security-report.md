---
title: "Security Report - 0000076-catch-up-token"
summary: "Security review of the REST token renewal."
---
# Security Report - 0000076-catch-up-token

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. The REST clients take their token from the same identity client as the Yjs provider. | `src/canvas-web/src/main.tsx` | Low | Not applicable |

## Areas checked

- Injection points: none new. The token goes only into the `Authorization` header.
- Credential handling: the clients now send a renewed token instead of an expired one. No token reaches a log, a URL, or storage. Renewal stays in `oidc-client-ts`.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. A failed renewal rejects the call before any request.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Each caller already handles a thrown error, and a client test checks that a failed renewal sends no request.

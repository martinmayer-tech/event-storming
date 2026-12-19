# Security Report - 0000139-web-security-headers

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The page still keeps the access token in session storage | `src/canvas-web/src/oidcClient.ts` | low | The policy blocks the known ways to run foreign code or send the token away. |
| The image sends no `Strict-Transport-Security` header | `src/canvas-web/nginx.conf` | low | The image serves plain HTTP behind a proxy. The README asks the proxy to add the header. |

- The build refuses an address that could end a directive or an nginx string.

## Risk register cross-check

- R-001 (The policy blocks a part of the page in one browser): mitigated. Every browser spec runs under the policy.
- R-002 (The PixiJS replacement module slows the canvas): mitigated. The performance gate in CI compares the head with the base commit.
- R-003 (A provider with endpoints on other origins fails to sign in): mitigated. `VITE_CONNECT_ORIGINS` adds origins.

## Overall risk

Low. No critical or high finding.

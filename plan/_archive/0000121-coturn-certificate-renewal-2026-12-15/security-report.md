# Security Report - 0000121-coturn-certificate-renewal

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The reload service shares the coturn PID namespace, so it can signal coturn | `deploy/coturn/compose.production.yml` `coturn-cert-reload` | Low | It runs as `nobody`, like coturn, and runs only a fixed script |
| The image declares ports and a `/var/lib/coturn` volume for the reload service | `coturn/coturn:4.6` image | Low | Compose publishes no port for it. The volume holds no secret. |
| No Docker socket or host path beyond `TURN_TLS_DIR` | `deploy/coturn/compose.production.yml` | Low | The test refuses `docker.sock` and `ports:` |

- Injection points: none. The script reads two fixed paths.
- Credential handling: the private key stays on a read-only mount. The script hashes it and logs no content.
- Path traversal: none.
- Dependency risk: none new. The service reuses `coturn/coturn:4.6`.
- Data exposure: one log line per reload, with no file content.

## Risk register

- R-001 open: a half-written pair. coturn keeps its old context on a failed load.
- R-002 mitigated: the service holds the reach above and no more.

## Overall

Low. No critical or high finding.

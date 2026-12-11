# Security Report - MCP token renewal

**Skill:** validate-and-accept
**Feature:** 0000023-mcp-token-renewal
**Version:** 0.14.0

> The review makes no code changes.

## Summary

**Overall Risk Assessment:** low
**Components Reviewed:** agent-mcp
**Review Scope:** code review, dependency audit, threat model

## Findings

| ID | Severity | Category | Component | Description | Recommendation | Status |
|----|----------|----------|-----------|-------------|----------------|--------|
| S-001 | medium | credential | agent-mcp | `EVENT_STORMING_REFRESH_TOKEN` is a long-lived secret in the process environment (`src/agent-mcp/src/config.ts`). A leak lets the holder take new access tokens until the provider revokes the session. | `docs/agent-mcp.md` tells the person to keep it in the host's secret store and revoke the session when the agent stops. | mitigated |
| S-002 | low | injection | agent-mcp | The issuer URL builds the discovery URL (`src/agent-mcp/src/tokenSource.ts`). `parseConfig` accepts only `https`, or `http` on a loopback host, as for the sync server URL. The client id must match `^[\w.-]{1,128}$`. The body uses `URLSearchParams`. | None. | mitigated |
| S-003 | low | ssrf | agent-mcp | The process posts the refresh token to the `token_endpoint` that the discovery document names. A hostile issuer could name another host. The person sets the issuer, so the trust matches the trust in the issuer itself. | None. | accepted |
| S-004 | informational | data-exposure | agent-mcp | Log lines `token-renewed` and `token-renewal-failed` hold the canvas and an HTTP status only. The P3 run found no token in any log line. | None. | mitigated |
| S-005 | informational | availability | agent-mcp | Each provider call has a 10 s timeout, and parallel renewals share one request. A 401 renews once and never loops. | None. | mitigated |

## Dependency Audit

| Package | Current Version | Known CVEs | Severity | Action Required |
|---------|----------------|------------|----------|----------------|
| none added | n/a | none | n/a | none |

## Threat Model

| Threat | Attack Vector | Affected Component | Likelihood | Impact | Existing Mitigation | Gap |
|--------|--------------|-------------------|------------|--------|--------------------|----|
| Refresh token theft | Read from the host environment or a log | agent-mcp | low | medium | Not logged, secret store advice, provider revocation | none |
| Token sent to a wrong host | A plain `http` issuer on a remote host | agent-mcp | low | medium | `https` or loopback rule in `parseConfig` | none |

## Risk register cross-check

- Design risk "a refresh token in the environment is a long-lived secret": the docs advice in S-001 mitigates it.

## Recommendations

1. None before production.

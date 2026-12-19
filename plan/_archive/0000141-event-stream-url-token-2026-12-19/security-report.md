# Security Report - 0000141-event-stream-url-token

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| An outside client that still sends `?token=` puts its token in proxy logs | `docs/agent-api.md` | low | The server refuses it with 401, so the owner of the client finds out at once. The guide says never to put a secret in a URL. |

- The server picks `event-storming.v1` or no name, so no answer can echo a token.

## Risk register cross-check

- R-001 (An outside client still sends `?token=`): accepted. The server answers 401, and the agent guide shows both header forms.
- R-002 (The answer echoes the token as a subprotocol): mitigated. A test reads the chosen name with the token offered first.

## Overall risk

Low. No critical or high finding.

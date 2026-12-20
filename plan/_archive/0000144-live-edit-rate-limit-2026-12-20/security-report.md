# Security Report - 0000144-live-edit-rate-limit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| Two server processes would double the pace of one person | src/sync-server/src/messagePace.ts | low | One process serves the product today, as ADR-0151 states for REST calls |

- The pace counts each signed-in person or agent, so more connections give no more messages.
- The server drops the waiting edits of a person who loses access.
- The log line holds the canvas and the subject, and no content.

## Risk register cross-check

- R-001 (A large offline edit waits): mitigated. It travels as one message, and 16 MiB pass at once.
- R-002 (A wait blocks a server stop): mitigated. A close ends each wait, and a test stops a server during a flood.

## Overall risk

Low. No critical or high finding.

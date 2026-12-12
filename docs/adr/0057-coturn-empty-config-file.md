---
title: "ADR 0057: coturn starts from an empty configuration file"
summary: "Both Compose files start coturn with -c /dev/null in place of -n, so its log holds no empty argument error and no missing-file warning."
status: "proposed"
component: "e2e"
version: "0.24.1"
---
# ADR-0057 - coturn starts from an empty configuration file

**Feature:** 0000042-coturn-start-argument
**Decided by:** agent
**Date:** 2026-12-12T05:08:12Z

## Context

The `coturn/coturn:4.6` image runs coturn 4.6.3, as its start log shows. coturn 4.6.3 reads `-n` in its first pass over the arguments. Its second pass has no case for `-n`, so it logs `ERROR: CONFIG: Unknown argument:` with an empty name. It still searches for `turnserver.conf` and warns twice that the file is missing. coturn logs these lines at every start from either Compose file. An operator can't tell them from a real fault.

## Decision

- The coturn commands in `docker-compose.yml` and `deploy/coturn/compose.production.yml` drop `-n`.
- Both start with `-c` and `/dev/null`. coturn reads the empty file, so every setting still comes from the command line.
- Both use the short flag. coturn 4.6.3 has no long form of `-c`.
- `src/e2e/deploy/coturn-start.test.ts` fails if either command holds `-n` again or loses `/dev/null`.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Drop `-n` and pass nothing | One argument fewer | coturn still warns twice about `turnserver.conf`, and a mounted file would take effect | The log keeps two false warnings |
| Mount an empty `turnserver.conf` | Uses the default search | Adds a file and a volume to both Compose files | `/dev/null` gives the same result with no file |
| Keep `-n` and document the error | No change to the services | The false error stays in every log | It hides real faults |

## Consequences

- A coturn start log shows no false error and no missing-file warning.
- An operator who wants a configuration file replaces `/dev/null` with its path.

## Related ADRs

- ADR-0036 - related-to
- ADR-0046 - related-to

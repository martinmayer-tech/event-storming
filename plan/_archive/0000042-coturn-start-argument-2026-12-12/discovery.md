---
title: "Discovery - 0000042-coturn-start-argument"
summary: "Raw findings before the self-check for the coturn start argument."
---
# Discovery - 0000042-coturn-start-argument

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds 0000001 to 0000041 |
| Git pre-flight | `ccr-faa7b161-q4ts8j` reset to `origin/main` at `d5fd898` after PR #43 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.0`, under `max-component-version`. `e2e` is at `0.24.0`.
- `docker-compose.yml` and `deploy/coturn/compose.production.yml` both start coturn 4.6.3 with `-n` as the first argument.
- With `-n`, coturn logs `ERROR: CONFIG: Unknown argument:` with an empty name. It also warns twice that it can't find `turnserver.conf`.
- A bisect over the arguments shows that `-n` alone causes the error. The server still starts.
- `-c /dev/null` names an empty configuration file. coturn then logs neither the error nor the two warnings.
- coturn 4.6.3 has no long form of `-c`. It rejects `--config=/dev/null`.
- Tests: `src/e2e/auth/realm.test.ts` reads `docker-compose.yml`. `src/e2e/deploy/turn-production.test.ts` reads the override.
- Constraining ADRs: ADR-0036 (proximity voice) and ADR-0046 (production coturn override).
- Backlog: empty.
- Repo instructions: none.

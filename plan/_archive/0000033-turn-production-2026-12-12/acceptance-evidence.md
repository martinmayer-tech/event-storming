---
title: "Acceptance Evidence - 0000033-turn-production"
summary: "Checks, security, execution, and docs evidence for the production coturn override."
---
# Acceptance Evidence - 0000033-turn-production

## Checks

| Check | Result |
|-------|--------|
| Library audit | The run adds no library and no image |
| Semantic coverage | 5 of 5 criteria map to a named test or a recorded run. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm typecheck` exit 0 |
| Tests, clean clone | 1011 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Build | `pnpm build` succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3 |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1, AC-2, AC-3 | `src/e2e/deploy/turn-production.test.ts`, describe `0000033 req-001 production override` |
| REQ-002 AC-1 | `src/e2e/deploy/turn-production.test.ts`, describe `0000033 req-002 required settings` |
| REQ-002 AC-2 | `docker compose config` run without `TURN_SECRET`, in `verification-report.md` |

## Security

- No critical or high finding. Overall risk: low. See `security-report.md`.
- S-003, medium: the relay ports bind on all addresses, as a public relay needs. The host firewall limits the rest. Accepted.

## Execution

- coturn 4.6.3 started from the override with a test certificate.
- Its log listed 10 blocked peer ranges and found both certificate files.
- Port 5349 answered TLSv1.3 with the test certificate subject.
- The merged config held public ports only and a read-only TLS mount.
- Without `TURN_SECRET`, `docker compose config` exited 1 and named the setting.
- The image logs an empty "Unknown argument" error with the base file too. coturn runs all the same.

## Search evidence

- No report named a missing program.

## Docs edit pass

- Changed docs: `README.md`, ADR-0046, and four files under `docs/`. The e2e coverage doc changed too.
- 2 cycles with 6 edits. `prose-check.mjs check` exit 0.

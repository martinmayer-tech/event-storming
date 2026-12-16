# Security Report - 0000125-facilitator-usability-kit

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A copied findings file could hold a participant name | `docs/usability/findings-template.md` | Low | The template uses participant codes. `docs/usability/test-plan.md` forbids names, emails, and employers in the repo (R-002). |
| The guard test reads a fixed repo path | `src/canvas-web/test/usability-kit.test.ts` | Low | The path is constant. No user input reaches it. |

- Injection points: none. No app code changed.
- Credential handling: none. The plan names Keycloak test users by code and holds no password.
- Path traversal: none.
- Dependency risk: no new dependency.
- Data exposure: none in the app. Recordings stay outside the repo.

## Overall risk

Low. No critical or high finding.

## Risk register

- R-001: mitigated by the guard test.
- R-002: mitigated by the template and the plan. It stays open until the human runs a round.

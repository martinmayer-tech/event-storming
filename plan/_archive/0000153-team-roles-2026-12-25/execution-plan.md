# Execution plan - 0000153-team-roles

## Units

| Unit | What it delivers | Tests |
|------|------------------|-------|
| U1 | The team rules: who may change whom, and the last-Owner guard | `team.test.ts` |
| U2 | The board handover in both access stores, and token revocation by creator | `team-handover.test.ts` |
| U3 | The Keycloak directory client and the test realm | `team-keycloak.test.ts` against a real Keycloak |
| U4 | The `/api/v1/team` routes and their wiring in the server and `main.ts` | `team-api.test.ts` |
| U5 | Docs: the agent API reference, the README settings, and the component file | prose and docs checks |

## Order

U1, then U2, then U3, then U4, then U5. Each unit starts with a failing test.

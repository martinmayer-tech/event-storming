# Execution plan - 0000156-team-mail

## Units

| Unit | What it delivers | Tests |
|------|------------------|-------|
| U1 | Mailpit in the local stack, SMTP in the test realm, and the CI wiring | `team-keycloak.test.ts` with Mailpit |
| U2 | The server realm, `setup.sh`, and `compose.server.yml` for the team features | `deploy/server.test.ts` |
| U3 | `team-setup.sh` for new and existing servers | `deploy/server.test.ts` with stand-in commands |
| U4 | The rehearsal runs `team-setup.sh`, opens the team page, and reads the mail | `rehearsal/public.rehearsal.ts` |
| U5 | Docs: the server README, the root README, and the component files | prose and docs checks |

## Order

U1, then U2, then U3, then U4, then U5. Each code unit starts with a failing test.

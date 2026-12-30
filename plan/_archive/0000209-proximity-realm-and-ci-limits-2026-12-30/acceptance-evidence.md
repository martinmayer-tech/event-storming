# Acceptance Evidence - 0000209-proximity-realm-and-ci-limits

1. Checks: eslint exit 0, and tsc exit 0 in five packages. Unit tests passed in every package. Self-corrections: 2.
2. Security: no open finding. See `security-report.md`.
3. Execution: a scratch Keycloak with the server realm gave `event-storming-backend` a token with the audience `proximity-chat` and no role. `proximity-setup.sh` passed a new realm twice, a missing client, a client made elsewhere, and two secrets that differ.
4. Search evidence: `server.test.ts`, `offsite.test.ts`, `ci-limits.test.ts`, `browser-projects.test.ts`, `storage.test.ts`, `proximity.test.ts`, `proximity-chat.test.ts`, and the four proximity tests of `canvas-web`.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: the proximity session's review added the kept secret, the pin move, the build context, the heartbeat check, the caps, and the undo.

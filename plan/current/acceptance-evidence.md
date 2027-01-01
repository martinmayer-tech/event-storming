# Acceptance evidence - 0000229-invite-username

## Checks

| Check | Result |
|-------|--------|
| Library audit | No package added |
| Semantic coverage | REQ-001 to REQ-003 map to `account-setup.test.ts`, `setup-page.test.tsx`, `team-keycloak.test.ts`, and `invite-email.spec.ts` by ID. REQ-004 maps to `history-panel.test.tsx`, `conversations.test.tsx`, `auth.test.tsx`, and `realm-profile.test.ts`. REQ-005 maps to `realm-profile.test.ts`, `server.test.ts`, and the docs check. |
| Lint and types | Clean in every package |
| Full suite, clean clone | 581, 702 with 138 skipped, 325, 1074, and 309 passed. The `OS gap:` line reads "local macos, CI ubuntu". |
| Baseline | No new failing suite, and none inherited |
| Archetype gates | No gates installed |
| Keycloak suite | 10 of 10 passed against a throwaway Keycloak 26.4.7 with this branch's test realm |
| Browser spec | `invite-email.spec.ts` passed its 3 cases in Chromium on a throwaway stack |

Self-corrections: 4 cycles.

1. The first full suite failed the coverage count guard. The canvas-web rows summed to 1073 against 1074, because the `snapshots.test.tsx` row read 12 for 13 cases.
2. The 0000228 browser case failed 2 runs in 9. The Share panel drops a press while its list reloads, so the Resend press now waits for the list.
3. The browser spec ran axe with a tick only. It now runs axe with the cross too.
4. The ADR-0182 decider edit broke the append-only ADR rule. ADR-0182 is back as it was, and the plan names the 0000166 account page instead.

## Security

No critical or high finding. S-001 to S-003 are low: username and address probing, both gated and limited, and an unverified address held until an Owner removes it. See `plan/current/security-report.md`.

## Execution

The agent ran Keycloak, the sync server, and the built page on a throwaway stack. It followed the emailed link, sent real HTTP requests, and walked the page in a browser. 14 criteria read `verified`. REQ-004 AC-1 and AC-2 read `not-verifiable`, with reasons in `plan/current/verification-report.md`. REQ-005 AC-3 reads `unverified (docs only)`.

The empty email field did not reproduce on Keycloak 26.4.7. The fix takes the Keycloak profile page off the invite path, and the browser spec proves the set-up page shows the invited address.

## Search evidence

No check reported a missing program.

## Docs edit pass

The pass covered `deploy/server/README.md`, ADR-0233, ADR-0234, and ADR-0235. A fresh-context subagent ran 1 cycle and made 11 edits. The final `prose-check.mjs` exit code was 0.

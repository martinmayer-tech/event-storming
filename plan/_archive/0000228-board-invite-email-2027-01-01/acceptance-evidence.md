# Acceptance evidence - 0000228-board-invite-email

## Checks

| Check | Result |
|-------|--------|
| Library audit | No package added |
| Semantic coverage | Each of REQ-001 to REQ-006 maps to `board-guests.test.ts`, `invite-delivery.test.ts`, `share-invite-delivery.test.tsx`, or `team-page.test.tsx` by its ID. REQ-007 maps to the docs check. |
| Lint and types | Clean in every package |
| Full suite, clean clone | 581, 690 with 137 skipped, 325, 1062, and 303 passed. The `OS gap:` line reads "local macos, CI ubuntu". |
| Baseline | No new failing suite, and none inherited |
| Archetype gates | Exit 0 |
| CI | Run 53069769583 failed 4 checks. The fixes landed in 0612d70c, and the final head ran green. |

Self-corrections: 1 cycle, with 3 fixes.

1. The **Make team member** button's accessible name lacked its visible text, which axe flagged in `team.spec.ts` (`src/canvas-web/src/TeamPage.tsx:865`).
2. The PostgreSQL sharing test expected members without `team: null` (`src/sync-server/test/api.test.ts`).
3. The rehearsals invited bob before `add-user.sh` added him. The invite now creates the account, so the script failed. The rehearsals now add bob first, as the guide orders (`src/e2e/rehearsal/firstSignIn.ts`).

## Security

No critical or high finding. S-001, account existence in the delivery, is medium and accepted. S-002, guest creation by Members and editor agent tokens, is medium and mitigated. See `plan/current/security-report.md`.

## Execution

The agent ran the sync server from source and sent real HTTP requests. 15 criteria read `verified`. REQ-001 AC-1, REQ-003 AC-3, and REQ-004 AC-2 read `not-verifiable`, with reasons in `plan/current/verification-report.md`. REQ-007 AC-1 reads `unverified (docs only)`. In CI, `invite-email.spec.ts` passed in Chromium against Keycloak and Mailpit, and the Keycloak suite passed 9 of 9.

## Search evidence

No check reported a missing program.

## Docs edit pass

The pass covered `deploy/server/README.md`, `docs/agent-api.md`, ADR-0231, and ADR-0232. It ran 1 cycle and made 10 edits. The final `prose-check.mjs` exit code was 0.

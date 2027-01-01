# Verification report - 0000228-board-invite-email

## What ran

1. The agent started the sync server from source with `tsx` on a free port. It used the memory stores, a memory team directory, local tokens, and a recording mailer. It then sent real HTTP requests with `fetch`. The script lived in the session scratch folder and did not enter the repository.
2. A second server started with no mailer, to observe mail off.
3. CI run 53069769583 ran the Keycloak suite against Keycloak 26.4 and Mailpit, and the Playwright spec `invite-email.spec.ts` in Chromium against the built app.

The local Docker stack has no Mailpit container and an old Keycloak, so the agent did not run the browser flow on this computer.

## Per criterion

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 a guest creates no board | Code read of the Yjs authenticate step | not-verifiable | The check sits at `src/sync-server/src/index.ts:861`. A local Yjs client run needs the full provider set-up, so only the test run covers it. |
| REQ-001 AC-2 a guest sees no team | HTTP | verified | `GET /api/v1/team/people` as a guest answered 403 `not-allowed`. |
| REQ-001 AC-3 the role shows | HTTP and CI browser | verified | The directory listed `gus:guest`. In CI the Team page rendered a guest row and axe flagged its button name, which the fix in 0612d70c changed. |
| REQ-002 AC-1 an Admin creates a member | HTTP | verified | An Owner PUT with `account: member` for `new.one+x@example.com` answered 200 with `account: created`, `team: member`, `mail: sent`. The directory held `new.one-x:member`. |
| REQ-002 AC-2 a Member creates a guest | HTTP | verified | A Member PUT with `account: member` answered 403 `member-needs-team-admin`. The same PUT with no account answered `created`, `guest`. |
| REQ-002 AC-3 a guest creates no account | HTTP | verified | A guest PUT answered 200 with `account: none` and `reason: inviter-cannot-create`. The directory gained no account. |
| REQ-003 AC-1 a verified person gets a link | HTTP | verified | The PUT for `bob@example.com` answered `existing`, `sent`. The mailer recorded the subject `You are invited to the board "Untitled canvas" on EventStorming`. |
| REQ-003 AC-2 an unverified person gets set-up again | HTTP | verified | A resend for the new unverified account answered `existing`, `sent`, and the directory gained no account. |
| REQ-003 AC-3 no team directory | Code read | not-verifiable | The local run always had a directory. The route answers `team-off` at `src/sync-server/src/inviteDelivery.ts`, and only the test run covers it. |
| REQ-004 AC-1 mail off | HTTP | verified | The server with no mailer answered `existing`, `mail: off` for bob, and the invite stayed listed. |
| REQ-004 AC-2 mail fails | CI browser and tests | not-verifiable | A failing mailer changes only the board-link mail, and the local run sent a resend that used Keycloak mail. |
| REQ-004 AC-3 send again | HTTP and CI browser | verified | `POST .../invites/{email}/email` answered 200 with a delivery, and 404 `invite-not-found` for an address with no invite. In CI Chromium, **Resend** reported the outcome and Mailpit held each email. |
| REQ-005 AC-1 an agent invites | HTTP | verified | An editor agent token PUT answered 200 with `created`, `guest`. |
| REQ-005 AC-2 an agent asks for a member | HTTP | verified | The same token with `account: member` answered 403 `member-needs-team-admin`. |
| REQ-005 AC-3 a viewer agent | HTTP | verified | A viewer agent token answered 403 `not-editor`. |
| REQ-006 AC-1 a promotion | HTTP | verified | An Owner PATCH of a guest to member answered 200 with `mailSent: true`. The mailer recorded `You are now a member of the EventStorming team`, and no set-password mail went out. |
| REQ-006 AC-2 promotion with mail off | HTTP | verified | With the mailer refusing, the PATCH answered 200 with `mailSent: false`, and the role changed. |
| REQ-006 AC-3 a Member can't promote | HTTP | verified | A Member PATCH answered 403 `not-allowed`. |
| REQ-007 AC-1 the guide | Read of `deploy/server/README.md` | unverified (docs only) | The guide gains "Share a board by email" and the `board-guest` step for `team-setup.sh`. |

No log line of the run held an address: 0 of 11 lines contained `@`.

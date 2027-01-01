# Verification report - 0000229-invite-username

## What ran

The human's local stack holds ports 8080, 1234, and 5173, so the agent left it running and built a throwaway stack beside it.

1. Keycloak 26.4.7 ran in the container `kc229` on port 18080. It imported the test realm of this branch, with the user profile, `account-setup`, and `editUsernameAllowed`.
2. The sync server ran from source on port 1240 with the memory stores. It used the test realm's team client and sent mail to the Mailpit of the local stack.
3. The built page ran under `vite preview` on port 5180, which the test realm allows.
4. A second container, `kc229s`, held the server realm as 0.62.0 ships it. The agent ran the Keycloak steps of `team-setup.sh` against it twice.

The agent drove the stack four ways:

- the scratch script `flow229.sh`, which followed an emailed link with curl
- the scratch script `api.sh`, which sent real HTTP requests with a PKCE token
- `invite-email.spec.ts` in Chromium, through a scratch Playwright config
- a manual walk in a Playwright browser

## Per criterion

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 the invited address shows | Browser | verified | The spec followed the Mailpit link, set a password, and signed in with the address. The **Email** field held the invited address. The manual walk showed `walk1798807953@example.test` in the field. |
| REQ-001 AC-2 the set-up role | HTTP and browser | verified | `flow229.sh` asked for `VERIFY_EMAIL` and `UPDATE_PASSWORD`. Keycloak showed the info page, the password page, and the ready page, with no profile page. The account ended verified with no required action. The server log of the spec read `invite-delivered` with `account: created`, and the page then showed the set-up form. |
| REQ-001 AC-3 finish and open the board | HTTP and browser | verified | `PUT /api/v1/team/me/setup` answered 200 `{"emailChanged":false,"verificationSent":false}`. A second GET answered 403 `not-in-setup`, and Keycloak listed no `account-setup`. In the browser, **Finish set-up** led to the canvas list with `walker-229` in the user menu. The spec then opened the invited board as Connected. |
| REQ-002 AC-1 tick and cross | HTTP and browser | verified | The check answered `taken` for `alice`, `format` for `Ab`, and available for a free name. In the browser `bob` showed a cross with "Taken. Choose another name." and a disabled button. `walker-229` showed a tick with "Available" and an enabled button. |
| REQ-002 AC-2 a race | HTTP | verified | A PUT with `alice` answered 409 `username-taken`. The directory race itself ran only in `account-setup.test.ts`, where the directory refuses the update after the check. |
| REQ-002 AC-3 accessible | Browser | verified | axe-core found no serious or critical violation in `main` with the cross and with the tick. The mark is `aria-hidden`, and the words sit in a polite live region that the field names. |
| REQ-002 limit | HTTP | verified | The 33rd check in a minute answered 429 `rate-limited`. |
| REQ-003 AC-1 same address | HTTP | verified | The PUT with the invited address answered `verificationSent: false`, and Keycloak kept `emailVerified: true`. |
| REQ-003 AC-2 held address | HTTP and browser | verified | A PUT with `carol@example.test` answered 409 `email-unavailable`, and the account kept its name. The page read "This address is not available." |
| REQ-003 AC-3 new address | Browser | verified | The page read **Check your inbox** with the new address, and Mailpit received a mail to it. A new sign-in with the new address stopped on "Confirm your email address", and no user menu showed. The invites turning into memberships ran only in `account-setup.test.ts`. |
| REQ-004 AC-1 history and chat | Unit tests | not-verifiable | The check needs a board with history and chat from before a rename. The memory stack held none, so only `history-panel.test.tsx` and `conversations.test.tsx` cover it. |
| REQ-004 AC-2 viewer refresh | Code read | not-verifiable | The change sits in `src/sync-server/src/index.ts` near the read-only connect. Observing it needs a renamed viewer on a shared board. |
| REQ-004 AC-3 policy | HTTP | verified | Keycloak refused a rename to `service-account-x` and to `ab` with 400 and the policy message. |
| REQ-005 AC-1 realm files | Realm import | verified | `kc229` imported the test realm. `GET users/profile` listed the pattern, the 3 to 64 length, and no `required` on the names, and `editUsernameAllowed` read true. |
| REQ-005 AC-2 live realm | Script steps | verified | On `kc229s`, the first run added `account-setup`, set the flag, and applied the profile. The second run found every role and changed nothing. |
| REQ-005 AC-3 guide | Read of `deploy/server/README.md` | unverified (docs only) | "Let invited people pick a user name" names `deploy/server/update.sh`, then `deploy/server/team-setup.sh mjm`. |

No log line of the run held an address. Only the pnpm banner held an `@`, in 1 of 326 lines.

## Root cause of the empty email

The agent did not reproduce the empty field on Keycloak 26.4.7. It tried both realm files, curl and a browser, and a resend in the same session. It also tried a refused password, a validation error, and `verifyEmail` on. Each time the field held the address. The Keycloak source renders that page from the stored user. An empty field means the live account had no stored address then, or the live profile differs from the files. The fix takes that page off the invite path, and the set-up page reads the address from the account.

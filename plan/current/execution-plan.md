# Execution Plan - An invited person picks a username

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000229-invite-username
**Version:** 0.63.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-setup-page.md](requirements/req-001-setup-page.md) | The invite ends on an app set-up page that shows the invited address. |
| [req-002-username-check.md](requirements/req-002-username-check.md) | A live tick or cross, a disabled button, and a 409 on a race. |
| [req-003-changed-address.md](requirements/req-003-changed-address.md) | A changed address is unique, proven by its own link, and blocks sign-in until then. |
| [req-004-renames.md](requirements/req-004-renames.md) | Renames keep the app working, and names follow them. |
| [req-005-realm-and-guide.md](requirements/req-005-realm-and-guide.md) | Realm files, the user profile, `team-setup.sh`, and the guide. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Latency | Username check answer | at most 1 second | unit tests and the browser suite |
| NFR-002 | Security | Check calls for each person | at most 30 a minute | unit tests |
| NFR-003 | Privacy | Addresses or names in `account-setup-done` log lines | 0 | unit tests read the log |
| NFR-004 | Accessibility | axe violations on the set-up page | 0 | canvas-web tests |

## API Summary

- `GET /api/v1/account/setup`: new. The signed-in person in set-up gets `{ email, username, firstName, lastName }`.
- `GET /api/v1/account/username-availability?name=`: new. `{ available, reason }`, with `reason` `format`, `taken`, or null.
- `PUT /api/v1/account/setup`: new. The body holds `email`, `username`, `firstName`, and `lastName`. The answer is `{ emailChanged, verificationSent }`, or 400, 403 `not-in-setup`, 409 `username-taken`, 409 `email-unavailable`, or 429.

## Data Model Summary

No database schema change. Keycloak gains the realm role `account-setup`, `editUsernameAllowed`, and a user profile with the username policy and optional names.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change | `src/sync-server/test/teamDirectory.ts` and `src/agent-mcp/test/harness.ts` implement `TeamDirectory`, which gains set-up methods | U1 |
| Public interface change | `src/sync-server/test/team-email-change.test.ts`, `team-agent-tokens-api.test.ts`, `token-expiry.test.ts`, `board-guests.test.ts`, `team-support.test.ts`, and `team.test.ts` build a directory | U1 |
| Output change | `src/sync-server/test/invite-delivery.test.ts` expects `UPDATE_PROFILE` in the set-up actions | U1 |
| Output change | `src/canvas-web/test/history-panel.test.tsx`, `chat-panel.test.tsx`, and `conversations.test.tsx` read names | U2 |
| Output change | `src/canvas-web/test/auth.test.tsx` reads the session username | U2 |
| Output change | `src/e2e/deploy/server.test.ts` lists the realm roles | U3 |
| Schema or data shape change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/account-setup.test.ts`, `src/canvas-web/test/setup-page.test.tsx`, `src/e2e/deploy/realm-profile.test.ts` | U1, U2, U3 |
| Diff reader | none found | none |
| Hook change | none found | none |

The runner globs pick up the new files: `src/sync-server/vitest.config.ts`, `src/canvas-web/vitest.config.ts`, and the e2e deploy tests.

## Branch-point reads

Read from `origin/main` at `6a4b1131`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/team.ts` | d3956889 | U1 |
| `src/sync-server/src/keycloakDirectory.ts` | d3956889 | U1 |
| `src/sync-server/src/api.ts` | d3956889 | U1 |
| `src/sync-server/src/inviteDelivery.ts` | d3956889 | U1 |
| `src/sync-server/src/index.ts` | d3956889 | U1 |
| `src/sync-server/src/accountSetup.ts` | new | U1 |
| `src/sync-server/test/teamDirectory.ts` | d3956889 | U1 |
| `src/agent-mcp/test/harness.ts` | d3956889 | U1 |
| `src/sync-server/test/invite-delivery.test.ts` | d3956889 | U1 |
| `src/sync-server/test/account-setup.test.ts` | new | U1 |
| `src/sync-server/test/team-keycloak.test.ts` | d3956889 | U1 |
| `src/sync-server/docs/openapi.yaml` | d3956889 | U1 |
| `src/canvas-web/src/main.tsx` | d3956889 | U2 |
| `src/canvas-web/src/auth.ts` | 9532a84d | U2 |
| `src/canvas-web/src/teamApi.ts` | d3956889 | U2 |
| `src/canvas-web/src/SetupPage.tsx` | new | U2 |
| `src/canvas-web/src/HistoryPanel.tsx` | 81c679cd | U2 |
| `src/canvas-web/src/ConversationViews.tsx` | d7206698 | U2 |
| `src/canvas-web/src/ChatPanel.tsx` | beccb31c | U2 |
| `src/canvas-web/src/CanvasPage.tsx` | d3956889 | U2 |
| `src/canvas-web/test/auth.test.tsx` | 4f62a916 | U2 |
| `src/canvas-web/test/history-panel.test.tsx` | 41132861 | U2 |
| `src/canvas-web/test/conversations.test.tsx` | 05bd2b13 | U2 |
| `src/canvas-web/test/setup-page.test.tsx` | new | U2 |
| `deploy/server/user-profile.json` | new | U3 |
| `deploy/keycloak/eventstorming-realm.json` | d3956889 | U3 |
| `deploy/server/realm/eventstorming-realm.json` | d3956889 | U3 |
| `deploy/server/team-setup.sh` | d3956889 | U3 |
| `deploy/server/add-user.sh` | 75484d88 | U3 |
| `src/e2e/deploy/server.test.ts` | d3956889 | U3 |
| `src/e2e/deploy/realm-profile.test.ts` | new | U3 |
| `src/e2e/tests/invite-email.spec.ts` | d3956889 | U4 |
| `deploy/server/README.md` | d3956889 | U5 |
| `docs/decisions-index.md` | d3956889 | U5 |
| `src/sync-server/component.yml` | d3956889 | U5 |
| `src/canvas-web/component.yml` | d3956889 | U5 |
| `src/sync-server/docs/interface-contract.md` | d3956889 | U5 |
| `src/sync-server/docs/test-coverage.md` | d3956889 | U5 |
| `src/canvas-web/docs/test-coverage.md` | d3956889 | U5 |
| `src/e2e/docs/test-coverage.md` | d3956889 | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Set-up API and directory (REQ-001 to REQ-004)

- `account-setup.test.ts`, then `accountSetup.ts` and the three routes in `api.ts`.
- The directory methods, the invite actions and role, and the viewer refresh in `index.ts`.
- The Keycloak suite and the OpenAPI file.

### U2 - Set-up page and names (REQ-001 to REQ-004)

- `setup-page.test.tsx`, then `SetupPage.tsx`, the set-up calls, the gate in `main.tsx`, the renewed username, and names by subject in history and chat.

### U3 - Realm and scripts (REQ-004, REQ-005)

- `realm-profile.test.ts`, then `user-profile.json`, both realm files, `team-setup.sh`, and `add-user.sh`.

### U4 - Browser spec (REQ-001 to REQ-003)

- `invite-email.spec.ts` follows the emailed link, sets a password, checks the address and the tick, and finishes set-up. A second case changes the address and meets Keycloak's block.

### U5 - Living docs (REQ-005)

- The server guide, the manifests, the contract, the coverage pages, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/team.ts`, `src/sync-server/src/keycloakDirectory.ts`, `src/sync-server/src/api.ts`, `src/sync-server/src/inviteDelivery.ts`, `src/sync-server/src/index.ts`, `src/sync-server/src/accountSetup.ts`, `src/sync-server/test/teamDirectory.ts`, `src/agent-mcp/test/harness.ts`, `src/sync-server/test/invite-delivery.test.ts`, `src/sync-server/test/account-setup.test.ts`, `src/sync-server/test/team-keycloak.test.ts`, `src/sync-server/docs/openapi.yaml` | 1 | The page calls these routes | none |
| U2 | U1 | `src/canvas-web/src/main.tsx`, `src/canvas-web/src/auth.ts`, `src/canvas-web/src/teamApi.ts`, `src/canvas-web/src/SetupPage.tsx`, `src/canvas-web/src/HistoryPanel.tsx`, `src/canvas-web/src/ConversationViews.tsx`, `src/canvas-web/src/ChatPanel.tsx`, `src/canvas-web/src/CanvasPage.tsx`, `src/canvas-web/test/auth.test.tsx`, `src/canvas-web/test/history-panel.test.tsx`, `src/canvas-web/test/conversations.test.tsx`, `src/canvas-web/test/setup-page.test.tsx` | 2 | none | none |
| U3 | U1 | `deploy/server/user-profile.json`, `deploy/keycloak/eventstorming-realm.json`, `deploy/server/realm/eventstorming-realm.json`, `deploy/server/team-setup.sh`, `deploy/server/add-user.sh`, `src/e2e/deploy/server.test.ts`, `src/e2e/deploy/realm-profile.test.ts` | 2 | none | none |
| U4 | U2, U3 | `src/e2e/tests/invite-email.spec.ts` | 3 | Needs the page and the realm | none |
| U5 | U4 | `deploy/server/README.md`, `docs/decisions-index.md`, `src/sync-server/component.yml`, `src/canvas-web/component.yml`, `src/sync-server/docs/interface-contract.md`, `src/sync-server/docs/test-coverage.md`, `src/canvas-web/docs/test-coverage.md`, `src/e2e/docs/test-coverage.md` (living docs unit) | 4 | Describes what U1 to U4 built | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Keycloak marks the invited address verified. See A-001 in the risk register.
- A realm import accepts the user profile. See A-002.

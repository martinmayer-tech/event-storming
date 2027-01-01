# Execution Plan - A board invite sends an email

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000228-board-invite-email
**Version:** 0.62.0
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-guest-role.md](requirements/req-001-guest-role.md) | A guest opens only shared boards, creates no board, and sees no team feature. |
| [req-002-invite-new-account.md](requirements/req-002-invite-new-account.md) | An invite to a new address creates a guest or member and sends the set-password email. |
| [req-003-invite-existing-account.md](requirements/req-003-invite-existing-account.md) | An invite to an existing account emails that person. |
| [req-004-delivery-status-and-resend.md](requirements/req-004-delivery-status-and-resend.md) | The Share panel says whether the email went out and sends it again. |
| [req-005-agent-invites.md](requirements/req-005-agent-invites.md) | Agent editor tokens invite, guest only. |
| [req-006-promote-guest.md](requirements/req-006-promote-guest.md) | An Owner or Admin makes a guest a team member. |
| [req-007-server-guide.md](requirements/req-007-server-guide.md) | The server guide says how invites create accounts. |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Latency | Invite answer with mail on | at most 5 seconds | the mailer timeout and the integration tests |
| NFR-002 | Security | Team Members created by a guest, a Member, or an agent | 0 | unit tests for each inviter |
| NFR-003 | Privacy | Email addresses in `invite-delivered` log lines | 0 | unit tests read the log |

## API Summary

- `PUT /api/v1/canvases/{canvasId}/invites/{email}`: the body takes an optional `account`. The `kind: invite` answer adds `delivery`. Editor agent tokens may call it.
- `POST /api/v1/canvases/{canvasId}/invites/{email}/email`: new. Runs delivery again and answers `{ delivery }`.
- `GET /api/v1/canvases/{canvasId}/members`: each member adds `team`.
- The Yjs connection to an unknown board id: refused with the reason `guest` for a guest.
- `PATCH /api/v1/team/people/{id}`: `role` takes `guest`. A promotion answers `mailSent` for the notice.

## Data Model Summary

No database schema change. Keycloak gains the realm role `board-guest`.

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Public interface change | `src/sync-server/test/teamDirectory.ts` implements `TeamDirectory`, which gains `findByEmail` and a redirect on `sendSetupEmail` | U1 |
| Public interface change | `src/sync-server/test/team.test.ts` checks `mayManage`, `mayGrant`, and `mayInherit` | U1 |
| Public interface change | `src/sync-server/test/api.test.ts` and `src/canvas-web/test/share-panel.test.tsx` check the invite answer | U2, U3 |
| Output change | `src/canvas-web/test/team-page.test.tsx` and `src/canvas-web/test/team-api.test.ts` read role labels | U3 |
| Output change | `src/e2e/deploy/server.test.ts` lists the realm roles | U4 |
| Schema or data shape change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | `src/sync-server/test/invite-delivery.test.ts`, `src/sync-server/test/board-guests.test.ts`, `src/canvas-web/test/share-invite-delivery.test.tsx`, `src/e2e/tests/invite-email.spec.ts` | U1, U2, U3, U4 |
| Diff reader | none found | none |
| Hook change | none found | none |

The runner globs pick up the new files: `src/sync-server/vitest.config.ts`, `src/canvas-web/vitest.config.ts`, and `src/e2e/playwright.config.ts` (`tests/*.spec.ts`).

## Branch-point reads

Read from `origin/main` at `e53288f9`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/sync-server/src/team.ts` | d7206698 | U1 |
| `src/sync-server/src/keycloakDirectory.ts` | 9532a84d | U1 |
| `src/sync-server/src/index.ts` | 05bd2b13 | U1 |
| `src/agent-mcp/test/harness.ts` | 4f77ad94 | U1 |
| `src/sync-server/test/teamDirectory.ts` | 9532a84d | U1 |
| `src/sync-server/test/team.test.ts` | 7caeb4ba | U1 |
| `src/sync-server/test/board-guests.test.ts` | new | U1 |
| `src/sync-server/src/api.ts` | d7206698 | U2 |
| `src/sync-server/src/inviteDelivery.ts` | new | U2 |
| `src/sync-server/src/index.ts` | 05bd2b13 | U2 |
| `src/sync-server/test/api.test.ts` | 01989389 | U2 |
| `src/sync-server/test/invite-delivery.test.ts` | new | U2 |
| `src/sync-server/test/team-keycloak.test.ts` | 9532a84d | U2 |
| `src/sync-server/docs/openapi.yaml` | d7206698 | U2 |
| `src/canvas-web/src/SharePanel.tsx` | d7206698 | U3 |
| `src/canvas-web/src/shareApi.ts` | d7206698 | U3 |
| `src/canvas-web/src/TeamPage.tsx` | f991391f | U3 |
| `src/canvas-web/src/teamApi.ts` | d7206698 | U3 |
| `src/canvas-web/src/BoardMenu.tsx` | d7206698 | U3 |
| `src/canvas-web/src/HomePage.tsx` | d7206698 | U3 |
| `src/canvas-web/test/share-panel.test.tsx` | d7206698 | U3 |
| `src/canvas-web/test/team-page.test.tsx` | 9532a84d | U3 |
| `src/canvas-web/test/share-invite-delivery.test.tsx` | new | U3 |
| `src/e2e/tests/invite-email.spec.ts` | new | U4 |
| `src/e2e/playwright.config.ts` | 4f77ad94 | U4 |
| `docker-compose.yml` | beccb31c | U4 |
| `deploy/keycloak/eventstorming-realm.json` | 4f77ad94 | U4 |
| `deploy/server/realm/eventstorming-realm.json` | 6b8be3a3 | U4 |
| `deploy/server/team-setup.sh` | 1804ae3e | U4 |
| `src/e2e/deploy/server.test.ts` | beccb31c | U4 |
| `deploy/server/README.md` | e53288f9 | U5 |
| `docs/agent-api.md` | d7206698 | U5 |
| `docs/decisions-index.md` | 1835f759 | U5 |
| `src/sync-server/component.yml` | beccb31c | U5 |
| `src/canvas-web/component.yml` | 8fab53c0 | U5 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Board guests (REQ-001, REQ-006)

- `board-guests.test.ts`, then the `guest` role in `team.ts`, `keycloakDirectory.ts`, and the memory directory. The claim check in `index.ts`. The promotion notice.

### U2 - Invite delivery (REQ-002 to REQ-005)

- `invite-delivery.test.ts`, then `inviteDelivery.ts`, the invite and resend routes in `api.ts`, the wiring in `index.ts`, the Keycloak suite, and the OpenAPI file.

### U3 - Share panel and Team page (REQ-001, REQ-004, REQ-006)

- `share-invite-delivery.test.tsx`, then the panel text, the guest or member choice, **Send email again**, the role labels, and the home page.

### U4 - Realm and browser spec (REQ-001, REQ-002, REQ-004)

- Both realm files, `team-setup.sh`, the Mailpit SMTP port, and `invite-email.spec.ts` against Mailpit.

### U5 - Living docs (REQ-005, REQ-007)

- The server guide, the agent API page, the manifests, and the decisions index.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/sync-server/src/team.ts`, `src/sync-server/src/keycloakDirectory.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/teamDirectory.ts`, `src/agent-mcp/test/harness.ts`, `src/sync-server/test/team.test.ts`, `src/sync-server/test/board-guests.test.ts` | 1 | The delivery code builds on the role | none |
| U2 | U1 | `src/sync-server/src/api.ts`, `src/sync-server/src/inviteDelivery.ts`, `src/sync-server/src/index.ts`, `src/sync-server/test/api.test.ts`, `src/sync-server/test/invite-delivery.test.ts`, `src/sync-server/test/team-keycloak.test.ts`, `src/sync-server/docs/openapi.yaml` | 2 | Uses the role and directory of U1 | none |
| U3 | U2 | `src/canvas-web/src/SharePanel.tsx`, `src/canvas-web/src/shareApi.ts`, `src/canvas-web/src/TeamPage.tsx`, `src/canvas-web/src/teamApi.ts`, `src/canvas-web/src/BoardMenu.tsx`, `src/canvas-web/src/HomePage.tsx`, `src/canvas-web/test/share-panel.test.tsx`, `src/canvas-web/test/team-page.test.tsx`, `src/canvas-web/test/share-invite-delivery.test.tsx` | 3 | none | none |
| U4 | U2 | `src/e2e/tests/invite-email.spec.ts`, `src/e2e/playwright.config.ts`, `docker-compose.yml`, `deploy/keycloak/eventstorming-realm.json`, `deploy/server/realm/eventstorming-realm.json`, `deploy/server/team-setup.sh`, `src/e2e/deploy/server.test.ts` | 3 | none | none |
| U5 | U3, U4 | `deploy/server/README.md`, `docs/agent-api.md`, `docs/decisions-index.md`, `src/sync-server/component.yml`, `src/canvas-web/component.yml` (living docs unit) | 4 | Describes what U1 to U4 built | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- The `canvas-web` client accepts the board as a redirect. See A-001 in the risk register.

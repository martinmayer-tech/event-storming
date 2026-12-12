---
title: "Verification Report - 0000069-owner-email-refresh"
summary: "What the agent ran to verify each acceptance criterion, and what it observed."
---
# Verification Report - 0000069-owner-email-refresh

## Started

- A scratch tsx probe started the sync server on the memory store with local test keys.
- Hocuspocus providers connected over WebSocket as `boss`, the first opener of canvas `c9`.
- REST calls used a token for `boss` with `Boss@x.io` verified.
- The same probe ran against the `origin/main` copies of `access.ts` and `api.ts`.

## Run

1. New code: the first connect, with the email unverified, claimed the canvas. The member list showed `email: null`.
2. New code: `PUT /invites/BOSS@x.io` with the verified token answered 409 `is-owner`. The canvas held no invite.
3. New code: a verified connect set the owner row to `boss@x.io`.
4. New code: a connect with an unverified `evil@x.io` left the row at `boss@x.io`.
5. Old code: step 2 answered 200 and stored an invite for the owner's own address.
6. Old code: the row stayed at `email: null` after the verified connect.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001 AC-1 | HTTP probe and route test | verified | Steps 2 and 5. `src/sync-server/test/api.test.ts:238`. |
| REQ-002 AC-1 | WebSocket probe and store test on both stores | verified | Steps 3 and 6. `src/sync-server/test/access.test.ts:154`. |
| REQ-002 AC-2 | WebSocket probe and store test on both stores | verified | Step 4. `src/sync-server/test/access.test.ts:165` also covers an over-long email. |

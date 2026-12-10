---
title: "Risk Register - Presence and history"
summary: "Technical, operational, security, and compliance risks of the presence list and the canvas history with their mitigations."
status: "active"
version: "0.9.0"
---
# Risk Register - Presence and history

**Feature:** 0000009-presence-history
**Version:** 0.9.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | technical | A sticky drag fires one Yjs transaction per frame and floods `canvas_history` with rows | high | medium | The recorder merges an update into the same actor's entry for that sticky while the entry is under 5 s old. A unit test drags one sticky 50 times in 2 s and expects one row. | open |
| R-002 | operational | History grows without bound on a busy canvas and fills the database | medium | medium | Each insert deletes the canvas's rows older than the newest 10,000. A PostgreSQL test inserts 10,005 entries and counts 10,000. | open |
| R-003 | security | A client sets a false name through awareness state and poses as another actor or as an agent | medium | medium | The server takes names from verified tokens only: `preferred_username` or the agent token name. A test sends a forged awareness name and checks that presence and history ignore it. | open |
| R-004 | security | A reader who lost access reads old sticky text through the history route or the MCP tool | low | low | Each history and presence read checks current access, as `GET /stickies` does. A test removes a member and expects 403 on both routes. | open |
| R-005 | compliance | Presence or history exposes an email address, which is personal data | medium | medium | Names never fall back to the email claim. A missing `preferred_username` gives "Person" plus 8 subject characters. Tests scan both routes, both pushes, and both MCP results for the `@` of a test email. | open |
| R-006 | operational | A failed history write throws inside the Yjs observer and blocks or drops the canvas edit | low | high | The recorder catches each store error, logs `history-write-failed` with the canvas id and error code, and drops the entry. A test with a failing store checks that the sticky still syncs. | open |
| R-007 | technical | The recorder misses edits made while no event stream is open, so history has gaps | medium | medium | The recorder hooks every loaded document at load, apart from the event stream feed. A test edits through Yjs with no stream open and finds the entry. | open |
| R-008 | technical | Presence entries stay after a socket drops without a close, so the list shows ghosts | medium | low | Hocuspocus `onDisconnect` and the stream close handler remove the entry. REST entries expire 60 s after the last call. A test with fake timers checks the expiry. | open |
| R-009 | security | History excerpts carry prompt-injected sticky text that steers an MCP agent | medium | medium | `get_history` results carry the UNTRUSTED note, as the sticky tools do. The OpenAPI text marks `excerpt` as untrusted data. | open |
| R-010 | technical | A push to every browser on each presence change lags the edit path on a canvas with many clients | low | medium | The server sends one stateless message per change and no per-client query. An integration test measures p95 below 500 ms for presence and 2 s for history on a local run. | open |
| R-011 | technical | Two sync-server units in batch 1 share the PostgreSQL test database, and migration 004 breaks the other unit's run | medium | low | U1 alone runs the database suites in batch 1. U2 runs its tests with `TEST_DATABASE_URL` unset. The full suite runs at the batch end. | open |
| R-012 | technical | The new `name` field on `RestContext` breaks the typecheck of tests that build the context by hand | high | low | U2 updates `src/sync-server/test/canvas-api.test.ts` line 717 in the same unit. | open |

## Assumptions Logged as Risks

| ID | Assumption | Impact if Wrong | Status |
|----|-----------|----------------|--------|
| A-001 | Keycloak sets `preferred_username` for every account. Likelihood medium. | The server shows "Person" with the short subject id | open |
| A-002 | A REST caller counts as present for 60 s after its last call. Likelihood medium. | A later row tunes the window | open |

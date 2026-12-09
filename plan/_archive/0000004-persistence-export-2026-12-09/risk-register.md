---
title: "Risk Register - Persistence and JSON exchange"
summary: "Technical, operational, and security risks with their mitigations."
status: "active"
version: "0.4.0"
---
# Risk Register - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0
**Overall Risk Level:** medium

## Risks

| ID | Category | Description | Likelihood | Impact | Mitigation | Status |
|----|----------|------------|------------|--------|-----------|--------|
| R-001 | operational | A crash loses up to 2 s of edits on the server | low | low | Debounce of 500 ms with a 2,000 ms cap. Connected clients resend unsynced state on reconnect. | open |
| R-002 | technical | A shutdown exits before `server.destroy()` stores every canvas | medium | high | `main.ts` awaits `stop()` before exit. An integration test stops the server with a pending change. | open |
| R-003 | operational | PostgreSQL in CI adds a failure point to the test job | medium | low | A service health check, and a clear skip notice outside CI | open |
| R-004 | security | A crafted JSON file writes bad data into a canvas | medium | medium | `parseCanvasJson` checks every field before any write, and caps size and count | open |
| R-005 | security | A connection string with a password lands in a log | low | high | The server never logs `DATABASE_URL`. Storage errors log the error code only. | open |
| R-006 | technical | Two server instances apply migrations at once | low | medium | `pg_advisory_lock` around the migration run | open |
| R-007 | technical | Storage tests skip on a machine with no PostgreSQL, so a fault hides locally | medium | low | CI sets the test database and fails when it is missing | open |
| R-008 | compliance | Sticky text may hold personal data that now persists | low | medium | No personal data fields. Row 0000005 adds access control. Deletion stays out of scope. | accepted |
| R-009 | technical | The full Yjs state for a large canvas makes each store slow | medium | low | Assumption: under 1 MB at 2,000 stickies. An integration test stores 2,000 stickies. | open |

---
title: "Build Log - 0000228-board-invite-email"
summary: "Working record of the pipeline run, maintained by the orchestrator."
---
# Build Log - 0000228-board-invite-email

> Created at discovery (P0). Appended by the orchestrator at each phase boundary. Survives session changes.

## Header

| Field | Value |
|-------|-------|
| Feature ID | `0000228-board-invite-email` |
| Pipeline start | `2027-01-01T00:56:41Z` |
| Tool | `claude-code` |
| Primary model | `primary tier` |
| Cheaper model | `cheaper tier` |
| Run speed | `fast` |

---

## Phase Log

### P0: Discovery

| Field | Value |
|-------|-------|
| Start | `2027-01-01T00:56:41Z` |
| End | `2027-01-01T01:02:00Z` |
| Wall clock | `5` |
| Wall clock (s) | `319` |
| Model tier | primary |
| Skills loaded | ravintio-north-star, ravintio-orchestrator |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Baseline: started 2027-01-01T00:57:19Z in a clean clone, output /private/tmp/claude-501/s/814267197612/scratchpad/baseline.txt. pnpm is not on PATH, so a shim runs npx pnpm@10.28.0. (2027-01-01T00:57:19Z)
- Baseline: ended 2027-01-01T01:00:32Z, exit 0, every suite passed. (2027-01-01T01:00:32Z)
- Scope Lock (error path): mail off or failed keeps the row, the panel says so, and Send email again retries [source: agent] (2027-01-01T01:01:25Z)
- Scope Lock (cross-session continuity): the invite row lands before mail, so a resend finishes any failed step [source: agent] (2027-01-01T01:01:25Z)
- Scope Lock complete. All four scenario paths captured. (2027-01-01T01:01:25Z)
- Human rules folded in: 2027-01-01 00:58 UTC (guest or member for owners and admins, guest only from members) and 01:00 UTC (promote a guest later). (2027-01-01T01:01:25Z)
- Design confirmed: agent (2027-01-01T01:01:52Z)
- Run speed: fast (2027-01-01T01:01:52Z) (2027-01-01T01:01:52Z)
- Complete: P0 (2027-01-01T01:02:00Z)

### P1: Plan

| Field | Value |
|-------|-------|
| Start | `2027-01-01T01:02:00Z` |
| End | `2027-01-01T01:06:52Z` |
| Wall clock | `4` |
| Wall clock (s) | `292` |
| Model tier | primary |
| Skills loaded | ravintio-plan |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- ADR numbers: docs/adr/.next-id is stale since 0000054. The run takes ADR-0231 and ADR-0232 after the last file, as recent runs did. (2027-01-01T01:02:31Z)
- Complete: P1 (2027-01-01T01:06:52Z)

### P2: Implement

| Field | Value |
|-------|-------|
| Start | `2027-01-01T01:06:52Z` |
| End | `2027-01-01T01:32:31Z` |
| Wall clock | `25` |
| Wall clock (s) | `1539` |
| Model tier | primary |
| Skills loaded | ravintio-implement |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- RED: U1 (code, 2027-01-01T01:08:28Z)
- GREEN: U1 (code, 2027-01-01T01:09:54Z)
- Tests run: REQ-001, REQ-006: board-guests, team, team-keycloak, account, team-support, team-email-change, team-handover, user-limits, sync-server (2027-01-01T01:09:54Z)
- Done: U1 (code, inline, none, 2027-01-01T01:10:12Z)
- Deviation: people claim a board by opening a new id over Yjs, and POST /api/v1/canvases takes team tokens only. The guest check sits on the claim in index.ts. ADR-0231, REQ-001, and the plan now say so. (2027-01-01T01:10:12Z)
- RED: U2 (code, 2027-01-01T01:12:30Z)
- GREEN: U2 (code, 2027-01-01T01:18:17Z)
- Tests run: REQ-002 to REQ-005: invite-delivery, api, board-guests, team-agent-tokens-api, canvas-api, message-pace, e2e deploy/server (2027-01-01T01:18:17Z)
- Rework: REQ-005 (U2): an editor team token now invites, so the 0000183 security test expects 200 on PUT and 403 on the withdraw (2027-01-01T01:18:17Z)
- Done: U2 (code, inline, none, 2027-01-01T01:18:36Z)
- RED: U3 (code, 2027-01-01T01:19:54Z)
- GREEN: U3 (code, 2027-01-01T01:22:56Z)
- Tests run: REQ-001, REQ-004, REQ-006: canvas-web full suite, 1062 passed (2027-01-01T01:22:56Z)
- Done: U3 (code, inline, none, 2027-01-01T01:23:02Z)
- RED: U4 (code, 2027-01-01T01:25:56Z)
- GREEN: U4 (code, 2027-01-01T01:26:00Z)
- Deviation: U4 runs its Mailpit spec in CI only, because the local stack has no Mailpit container. The agent did not recreate the local containers. (2027-01-01T01:26:00Z)
- Tests run: REQ-002, REQ-003, REQ-004: invite-email.spec.ts listed and type-checked, coverage-counts.test.ts passed (2027-01-01T01:26:00Z)
- Done: U4 (code, inline, none, 2027-01-01T01:26:01Z)
- RED: U5 (content, 2027-01-01T01:27:06Z)
- GREEN: U5 (content, 2027-01-01T01:28:08Z)
- Done: U5 (content, inline, none, 2027-01-01T01:28:08Z)
- Rework: REQ-007 (U5): the product version trailed the canvas-web bump, so product.yml and about.md now read 0.62.0 (2027-01-01T01:32:05Z)
- Tests run: full suite: 2960 passed, 2 failed, then the 2 product-version cases passed after the fix (2027-01-01T01:32:05Z)
- Complete: P2 (2027-01-01T01:32:31Z)

### P3: Validate and Accept

| Field | Value |
|-------|-------|
| Start | `2027-01-01T01:32:31Z` |
| End | `2027-01-01T01:56:50Z` |
| Wall clock | `24` |
| Wall clock (s) | `1459` |
| Model tier | primary |
| Skills loaded | ravintio-validate-and-accept |
| Agents spawned | `1` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Rework: REQ-001 (U3): the Make team member button's name did not hold its visible text, which axe flags on the Team page (2027-01-01T01:42:47Z)
- Rework: REQ-004 (U2): the PostgreSQL sharing test now expects team null on each member (2027-01-01T01:42:47Z)
- Rework: REQ-002 (U4): the rehearsals add bob before the invite, because an invite to an address with no account now creates one (2027-01-01T01:42:47Z)
- Docs edit pass: a subagent reviewed README, agent-api, ADR-0231, and ADR-0232 in 1 cycle, made 10 edits, and prose-check exited 0 (2027-01-01T01:46:03Z)
- Complete: P3 (2027-01-01T01:56:50Z)

### P4: Ship

| Field | Value |
|-------|-------|
| Start | `2027-01-01T01:56:50Z` |
| End | `2027-01-01T02:06:55Z` |
| Wall clock | `10` |
| Wall clock (s) | `605` |
| Model tier | primary |
| Skills loaded | ravintio-ship |
| Agents spawned | `0` |
| MCP calls | `0` |
| Parallel task batches | `0` |
| Notes | `none` |
- Self-corrections: 1 (the CI cycle on PR #281 with 3 fixes) (2027-01-01T01:56:50Z)
- Complete: P4 (2027-01-01T01:56:50Z)

- P4 closed: 2027-01-01T02:06:55Z
---

## Summary

| Metric | Value |
|--------|-------|
| Total phases completed | `5` |
| Total wall clock | `70` |
| Total wall clock (s) | `4214` |
| Total agents spawned | `1` |
| Total MCP calls | `0` |
| Phases using parallelism | `0` |
| Primary tier agent calls | `1` |
| Cheaper tier agent calls | `0` |
| Self-corrections | `1` |
| Phases skipped | `none` |
- CI duration: 44s (run 53072609368, 2027-01-01T02:07:36Z)
- Merged: PR #281 (2027-01-01T02:06:55Z)

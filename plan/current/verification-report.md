# Verification Report - 0000147-production-rehearsal

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. The rehearsal never completed on the Mac of the human. In two runs the 2 GiB Docker VM ran short of memory, and the stack failed to start. The rehearsal passed in CI.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: the production stack works over TLS | Playwright | verified | public.rehearsal.ts in CI: two browsers signed in over TLS, read the security headers, and shared an edit |
| AC-2: voice works through the relay alone | Playwright | verified | public.rehearsal.ts in CI: each browser received more than 100 audio packets with sound, relay to relay, over TURN with TLS. Without the coturn fix, the same step failed. |
| AC-3: private addresses stay closed | Playwright | verified | public.rehearsal.ts in CI: coturn refused a peer in 10.0.0.0/8. turn-production.test.ts: the allowed list holds one address. |

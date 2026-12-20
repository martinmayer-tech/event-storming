# Verification Report - 0000148-server-deployment

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. The rehearsal of the server files passed twice on the Mac of the human.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: setup makes safe settings | Vitest | verified | server.test.ts: `setup.sh` wrote a private file with four secrets, kept it, and refused five bad inputs |
| AC-2: outsiders find no open door | Vitest and Playwright | verified | server.test.ts: only the proxy and coturn have public ports. public.rehearsal.ts: the admin pages answered 404. |
| AC-3: people and data are safe | Playwright | verified | public.rehearsal.ts: two people signed in with one-time passwords, a restore brought back both databases, and a script removed a person |

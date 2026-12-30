# Verification Report - 0000208-backup-restore-drill

## Started

- The Vitest suites of all five packages ran, with sync-server on a throwaway PostgreSQL.
- A local Playwright run took the screenshot of the notice.
- CI ran every suite for PR 246.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| REQ-001: restore drill | Vitest | verified | drill.test.ts |
| REQ-002: heartbeat | Vitest | verified | drill.test.ts and offsite.test.ts |
| REQ-003: restore epoch and notice | Vitest and screenshot | verified | restore-epoch.test.ts, restored-notice.test.tsx, and goal20-final-restore-notice.png |

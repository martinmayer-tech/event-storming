# Verification Report - 0000150-azure-backup

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. The rehearsal ran the real `age` and `rclone` against Azurite on the Mac of the human.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: a copy arrives encrypted and brings the app back | Vitest and Playwright | verified | offsite.test.ts: a bad key, a failed copy, and a wrong checksum stop the copy. public.rehearsal.ts: both databases came back from encrypted copies after the server lost its own files. |
| AC-2: Azure protects the copies | Terraform test | verified | backup.tftest.hcl: 30 days for every version, no shared key, and one role on one container for the server |
| AC-3: silence means trouble | Vitest and Playwright | verified | offsite.test.ts: a silent app, an old backup, and half a backup each stopped the call. public.rehearsal.ts: the call arrived while all was well. |

---
title: "Discovery - 0000150-azure-backup"
summary: "Raw findings before the self-check for Encrypted backups in Azure Storage."
---
# Discovery - 0000150-azure-backup

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000150-azure-backup` at `origin/main` after PR #159 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.101`.
- `deploy/server/backup.sh` writes two files a day to the disk of the server.
- The process for VictoriaLogs uses `age`, a ZRS account with shared keys off, and version-level immutability. A real account proved it.
- Alpine 3.23 ships `age` 1.2.1 and `rclone` 1.72.1 as signed packages.
- Azurite emulates Blob Storage with no account, but neither Entra ID nor immutability.
- Backlog: pulled in 0000150. The other entries serve later rows.
- Repo instructions: none.

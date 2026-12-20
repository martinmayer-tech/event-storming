---
title: "ADR 0167: Encrypted backups in Azure Storage"
summary: "The server encrypts each backup with age and copies it to a dedicated Azure account that keeps every version for 30 days."
status: "proposed"
component: "e2e"
version: "0.1.0"
---
# ADR-0167 - Encrypted backups in Azure Storage

**Feature:** 0000150-azure-backup
**Decided by:** agent
**Date:** 2026-12-20T13:14:45Z

## Context

A few people will use the app in earnest, and its backups sit on the disk of the server. The human already runs an immutable backup process for VictoriaLogs in another repository. It encrypts with `age`, and writes to a dedicated Azure account with version-level immutability.

## Decision

- `deploy/azure-backup` creates the same kind of account with Terraform: no shared keys, three zones, versions, and version-level immutability.
- The server encrypts each file with the public key of an `age` pair. The secret key never reaches the server.
- The server signs in with a certificate whose one role covers one container.
- A file counts as copied only after the MD5 that Azure reports equals the MD5 of the encrypted file.
- Azure keeps each version for 30 days. The process for VictoriaLogs keeps 365, but these files hold names and email addresses of other people.
- The rule starts unlocked. The human locks it after a proven copy and a proven restore.
- The server calls an outside monitor only while the app answers and a recent backup exists. A missing call alerts a person.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Reuse the Python tool of VictoriaLogs | Proven on real data | It knows day partitions, the macOS Keychain, and launchd | Only its design fits a Linux server |
| The Azure command line | The same tool as the process for VictoriaLogs | A far larger image on a small server | `rclone` signs in with the same certificate and runs against the Azurite emulator |
| A signed address that only adds files | The server could not read a backup | It needs shared keys, which the process for VictoriaLogs turns off | One kind of access for both processes is safer to run |
| A longer time, such as 365 days | More history | A person who asks for removal would wait a year | 30 days outlasts most late discoveries |

## Consequences

**Positive:**
- A lost server, or a thief on it, cannot destroy the backups inside the 30 days.
- The rehearsal encrypts, copies, fetches, decrypts, and restores a backup.
- One monitor covers the app, its certificates, and its backups.

**Negative:**
- A lost secret key makes every copy unreadable.
- The certificate expires after a year, and a person must renew it.
- Until a person locks the rule, the owner of the account can remove it.
- No test has used a real Azure account.

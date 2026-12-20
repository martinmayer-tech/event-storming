---
title: "Backlog Entry: 0000150 - Encrypted backups in Azure Storage"
summary: "Encrypted backups in Azure Storage."
status: "open"
priority: "medium"
theme: "deployment"
---
# Backlog Entry: 0000150 - Encrypted backups in Azure Storage

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The server keeps its backups on its own disk, so a lost disk loses every canvas. Nobody learns that the app or its backups stopped.

## Suggested Action

Encrypt each backup with `age` and copy it to a dedicated Azure account with version-level immutability. Follow the backup process of the VictoriaLogs store. Report to an outside monitor while all is well.

## Why Deferred

The twelfth goal covered local backups only. The human asked for this on 2026-12-20.

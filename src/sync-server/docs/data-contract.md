---
title: "Data Contract: Sync Server"
summary: "Defines the schema of the canvas documents that the sync server owns."
status: "active"
version: "0.1.0"
---
# Data Contract - Sync Server

**Component:** sync-server
**Feature:** 0000001-walking-skeleton
**Owner:** sync-server
**Schema Version:** 0.1.0

## Tables

The sync server holds no SQL tables in this version. It holds one Yjs document per canvas id in memory. `board-model` defines the schema (ADR-0003).

### Canvas document

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| stickies | `Y.Map<Y.Map>` | no | empty map | Key is the sticky UUID |

### Sticky

| Column | Type | Nullable | Default | Constraints |
|--------|------|----------|---------|------------|
| id | string | no | random UUID | Equals the map key |
| text | string | no | none | 0 to 500 characters |
| x | number | no | none | Finite |
| y | number | no | none | Finite |
| createdAt | number | no | `Date.now()` | Milliseconds since the epoch |

**Indexes:**
- None

**Relationships:**
- Each sticky belongs to one canvas document.

## Invariants

- Only `board-model` functions write the `stickies` map.
- A canvas id matches `^[a-z0-9-]{1,64}$`.

## Migration History

| ID | Version | Description | Status | Destructive |
|----|---------|------------|--------|------------|
| M-001 | 0.1.0 | Initial schema | applied | no |

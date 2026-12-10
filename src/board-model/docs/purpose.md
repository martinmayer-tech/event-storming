---
title: "Purpose: Board Model"
summary: "Why the board model exists and what it does."
status: "active"
version: "0.7.0"
---
# Purpose - Board Model

**Component:** board-model
**Type:** component-pack (TypeScript library)
**Feature:** 0000004-persistence-export

## Summary

Board Model defines the shared canvas document and the sticky operations. Every client writes stickies through these functions, so every client writes one schema.

## Responsibilities

- Define the Yjs canvas document schema: a `stickies` map of nested maps, keyed by sticky UUID (ADR-0003).
- Provide the only functions that write stickies: `addSticky`.
- Read stickies in a stable order: `listStickies`.
- Reject sticky text over 500 characters and coordinates that are not finite.
- Own the canvas JSON format, version 1: `exportCanvas`, `serialiseCanvas`, `parseCanvasJson`, and `importCanvas` (ADR-0012).
- Check every field of an imported file before any write.
- Provide the schema check for a changed sticky and the REST body parsers, which `sync-server` runs on every write (ADR-0020).

## Not Responsible For

- Network transport. `sync-server` and the Hocuspocus provider in `canvas-web` move the updates.
- Rendering. `canvas-web` draws the stickies.
- Storage of any kind.

## Data Ownership

Board Model owns the canvas JSON format. See `data-contract.md`. It stores no data. It also defines the schema of the canvas documents that `sync-server` owns. That schema lives in `src/sync-server/docs/data-contract.md`.

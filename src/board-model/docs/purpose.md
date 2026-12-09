---
title: "Purpose: Board Model"
summary: "Why the board model exists and what it does."
status: "active"
version: "0.1.0"
---
# Purpose - Board Model

**Component:** board-model
**Type:** component-pack (TypeScript library)
**Feature:** 0000001-walking-skeleton

## Summary

Board Model defines the shared canvas document and the sticky operations. Every client writes stickies through these functions, so every client writes one schema.

## Responsibilities

- Define the Yjs canvas document schema: a `stickies` map of nested maps, keyed by sticky UUID (ADR-0003).
- Provide the only functions that write stickies: `addSticky`.
- Read stickies in a stable order: `listStickies`.
- Reject sticky text over 500 characters and coordinates that are not finite.

## Not Responsible For

- Network transport. `sync-server` and the Hocuspocus provider in `canvas-web` move the updates.
- Rendering. `canvas-web` draws the stickies.
- Storage of any kind.

## Data Ownership

Board Model owns no data. It defines the schema of the canvas documents that `sync-server` owns. It has no data contract. The schema lives in `src/sync-server/docs/data-contract.md`.

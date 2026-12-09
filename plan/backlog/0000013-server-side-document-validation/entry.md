---
title: "Backlog Entry: 0000013 - Server-side document validation"
summary: "The sync server applies Yjs updates without checking them against the canvas schema."
status: "open"
priority: "high"
theme: "security"
---
# Backlog Entry: 0000013 - Server-side document validation

**Source feature:** 0000001-walking-skeleton

**Source phase:** P3

**Deferral source:** discovered mid-flight

**Date filed:** 2026-12-09

---

## Problem

`board-model` checks sticky text length and coordinates on the client only. A modified client can send any Yjs update, and `src/sync-server/src/index.ts` stores it. The north star requires the server to validate all input.

## Suggested Action

Validate each document change on the server against the ADR-0003 schema, and refuse an update that breaks it. Agents in 0000007-agent-api need the same check.

## Why Deferred

Checking CRDT updates needs its own design decision. Roadmap rows 0000005-human-auth and 0000007-agent-api add untrusted writers, so one of them takes it.

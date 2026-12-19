---
title: "Backlog Entry: 0000138 - Supported nginx release"
summary: "Supported nginx release, from the security scan of 2026-12-19."
status: "open"
priority: "low"
theme: "dependencies"
---
# Backlog Entry: 0000138 - Supported nginx release

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

`src/canvas-web/Dockerfile` builds on `nginx:1.27-alpine`. That branch reached its end of life in June 2025 and gets no security fixes.

A code reading found this. No test has reproduced it.

## Suggested Action

Move to a supported nginx release, and check the choice against the nginx security advisories page.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.

---
title: "Backlog Entry: 0000137 - Supported coturn release and relay limits"
summary: "Supported coturn release and relay limits, from the security scan of 2026-12-19."
status: "open"
priority: "low"
theme: "dependencies"
---
# Backlog Entry: 0000137 - Supported coturn release and relay limits

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-19

---

## Problem

Compose pins `coturn/coturn:4.6`. Release 4.9.0 fixes CVE-2026-27624, which affects the blocked peer ranges. Later releases fix CVE-2026-73212 and CVE-2026-73213 in the same area. The version ranges come from a web search and need a check against the upstream advisories. The production override also sets no relay quota, and its blocked ranges leave out some special-purpose ranges.

A code reading found this. No test has reproduced it.

## Suggested Action

Move both Compose files to a current coturn release. Add the missing special-purpose ranges and a quota for each user and for the server. Check that voice and certificate renewal still work.

## Why Deferred

The scan changed no code. The human set the fix as part of the tenth goal.

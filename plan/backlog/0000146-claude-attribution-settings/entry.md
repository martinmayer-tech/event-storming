---
title: "Backlog Entry: 0000146 - Claude Code attribution settings"
summary: "Claude Code attribution settings, from the open items of the tenth goal."
status: "open"
priority: "low"
theme: "process"
---
# Backlog Entry: 0000146 - Claude Code attribution settings

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The commit hook and the CI check refuse AI attribution and session links. Claude Code adds both by default, so each session has to work around it. The pack writes empty `commit` and `pr` values, and neither one covers the session link.

## Suggested Action

Commit a project settings file that sets `attribution.commit` and `attribution.pr` to empty strings and `attribution.sessionUrl` to false. The human chose to keep the ban.

## Why Deferred

The tenth goal did not cover it. The human set the fix as part of the eleventh goal.

---
title: "Backlog Entry: 0000148 - Deployment files for one server"
summary: "Deployment files for one server."
status: "open"
priority: "medium"
theme: "deployment"
---
# Backlog Entry: 0000148 - Deployment files for one server

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The production files need a TLS proxy, a sign-in service, and backups that the person who deploys must build alone. So nobody outside this Mac can use the app, and remote usability sessions cannot start.

## Suggested Action

Add files and scripts that run the whole app on one Linux server. They include a proxy with automatic certificates, a Keycloak with no test users, daily backups, and a checklist.

## Why Deferred

The eleventh goal covered a rehearsal only. The human set this as the twelfth goal.

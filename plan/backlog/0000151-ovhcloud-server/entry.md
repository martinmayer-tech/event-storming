---
title: "Backlog Entry: 0000151 - Files for an OVHcloud server"
summary: "Files for an OVHcloud server."
status: "open"
priority: "medium"
theme: "deployment"
---
# Backlog Entry: 0000151 - Files for an OVHcloud server

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The Terraform files create a server on AWS only. The human chose OVHcloud, where the same memory costs less.

## Suggested Action

Describe the OVHcloud server and its DNS records in Terraform. Add a script that installs Docker, closes SSH to passwords, and sets the firewall.

## Why Deferred

Row 0000150 comes first, because the server needs its backups before people rely on it.

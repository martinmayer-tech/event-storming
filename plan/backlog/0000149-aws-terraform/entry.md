---
title: "Backlog Entry: 0000149 - Terraform for an AWS server"
summary: "Terraform for an AWS server."
status: "open"
priority: "medium"
theme: "deployment"
---
# Backlog Entry: 0000149 - Terraform for an AWS server

**Source feature:** none (human request)

**Source phase:** none (human request)

**Deferral source:** human request

**Date filed:** 2026-12-20

---

## Problem

The guide to one server asks a person to create the server, the address, and the firewall rules by hand. A missed port breaks voice, and an extra one opens a risk.

## Suggested Action

Describe the AWS server in Terraform. That covers a 4 GB Lightsail server in London, a static address, the firewall, daily snapshots, and the DNS records. Test the files with a mock, so no test needs an account.

## Why Deferred

The human asked for it on 2026-12-20, after work on the server files began.

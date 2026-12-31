---
title: "Scope - The guides give the real DNS records"
summary: "Defines what is in scope and out of scope."
status: "active"
version: "0.1.0"
---
# Scope - The guides give the real DNS records

**Feature:** 0000227-dns-cname-guide
**Version:** no version change

## In Scope

- The DNS steps in `deploy/server/README.md`.
- The DNS step in `plan/north-star-report.md`.
- A revision in ADR-0227, and ADR-0230.

## Out of Scope

- Any edit to `deploy/aws/` or `deploy/ovh/`.

## Deferred

- Terraform that makes `CNAME` records.

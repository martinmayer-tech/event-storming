---
title: "Discovery - 0000149-aws-terraform"
summary: "Raw findings before the self-check for Terraform for an AWS server."
---
# Discovery - 0000149-aws-terraform

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000149-aws-terraform` at `origin/main` after PR #157 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.100`.
- The AWS provider 6.75 has resources for the server, the address, the firewall, and the snapshots.
- Ubuntu 24.04 ships Docker Compose 2.40, and the app needs 2.24.
- A change of most Lightsail settings replaces the server.
- Terraform can test a plan with a mock provider and no account.
- Backlog: pulled in 0000149. The other entries serve later rows.
- Repo instructions: none.

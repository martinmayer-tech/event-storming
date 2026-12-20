---
title: "Discovery - 0000151-ovhcloud-server"
summary: "Raw findings before the self-check for Files for an OVHcloud server."
---
# Discovery - 0000151-ovhcloud-server

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000151-ovhcloud-server` at `origin/main` after PR #160 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.102`.
- The public price list of OVHcloud offers `vps-2027-model1` in the data centre `UK` with Ubuntu 24.04.
- The provider 2.27 can order a server, and then pays with the default method of the account.
- `ufw` does not filter the ports that Docker publishes, and the app publishes only public ports.
- `sshd` takes the first value it reads, so a file that sorts first wins.
- Backlog: pulled in 0000151. The other entries serve later rows.
- Repo instructions: none.

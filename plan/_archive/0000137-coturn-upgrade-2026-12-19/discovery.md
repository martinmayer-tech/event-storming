---
title: "Discovery - 0000137-coturn-upgrade"
summary: "Raw findings before the self-check for Supported coturn release and relay limits."
---
# Discovery - 0000137-coturn-upgrade

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000137-coturn-upgrade` at `origin/main` after PR #139 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.88`.
- Both Compose files pin `coturn/coturn:4.6`. The newest release is 4.19.2, from 2026-11-18.
- The upstream advisories list fixes that the peer blocklist needs: CVE-2026-27624 (4.9.0), CVE-2026-53450 (4.13.0), CVE-2026-73212 (4.13.1), and CVE-2026-73213 (4.16.0).
- coturn 4.19.2 rejects `--no-dtls` and prints its usage, because DTLS is now off by default. It logs `--no-cli` as a deprecated option.
- A probe showed that the range `::-::ffff:ffff` also blocks every IPv4 peer, so the list must not hold it.
- The relay range holds 41 ports, and no quota stops one person from taking them all.
- Backlog: pulled in 0000137. The other entries serve later rows.
- Repo instructions: none.

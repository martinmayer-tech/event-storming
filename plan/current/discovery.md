---
title: "Discovery - 0000227-dns-cname-guide"
summary: "Raw discovery-pass findings for the DNS record fix."
---
# Discovery - 0000227-dns-cname-guide

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000227-dns-cname-guide, cut from origin/main at 6a919304` |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.61.1`.
- The human states the live DNS: one `A` record for the domain at a 300-second TTL. `sync`, `auth`, `turn`, `chat`, and `media` are `CNAME` records to the domain.
- `deploy/server/README.md` asks for six `A` records. `plan/north-star-report.md` asks the human to set six TTLs.
- ADR-0227 sets the rebuild time target and relies on a short TTL.
- `deploy/aws/main.tf` and `deploy/ovh/main.tf` make six `A` records, each with a TTL of 300 seconds.

# Cost Model - Human sign-in and canvas access

**Feature:** 0000005-human-auth
**Version:** 0.5.0

> The feature runs locally and in CI only. No cloud spend applies.

## Summary

| Category | Estimated Monthly Cost | Notes |
|----------|----------------------|-------|
| Compute | 0 | Local Docker Compose and CI runners |
| Storage | 0 | Three small tables in the local volume |
| Network / Egress | 0 | Loopback ports only |
| Third-party Services | 0 | Keycloak runs locally |
| **Total** | **0** | No cloud deployment |

## Compute Costs

| Component | Service | Instance / SKU | Quantity | Unit Cost | Monthly Cost | Scaling Trigger |
|-----------|---------|---------------|----------|-----------|-------------|----------------|
| keycloak | Local Docker Compose | `keycloak/keycloak:26.4` | 1 | 0 | 0 | not applicable |
| CI | GitHub Actions | Keycloak container in the end-to-end, perf, and Compose jobs | 3 | adds 20 to 40 s per job | 0 | not applicable |

## Storage Costs

| Store | Service | Capacity | Unit Cost | Monthly Cost | Growth Rate |
|-------|---------|----------|-----------|-------------|------------|
| Membership tables | Local `pgdata` volume | Under 1 KB per member or invite | 0 | 0 | One row per member |

## Network / Egress Costs

| Path | Volume | Unit Cost | Monthly Cost |
|------|--------|-----------|-------------|
| Not applicable | 0 | 0 | 0 |

## Third-party Services

| Service | Purpose | Pricing Model | Estimated Usage | Monthly Cost |
|---------|---------|--------------|----------------|-------------|
| Not applicable | Not applicable | Not applicable | 0 | 0 |

## Assumptions

1. GitHub Actions minutes stay inside the free allowance for a public or personal repository.
2. The team runs no cloud deployment in this feature.

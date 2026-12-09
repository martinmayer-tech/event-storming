# Cost Model - Persistence and JSON exchange

**Feature:** 0000004-persistence-export
**Version:** 0.4.0

> The feature runs locally and in CI only. No cloud spend applies.

## Summary

| Category | Estimated Monthly Cost | Notes |
|----------|----------------------|-------|
| Compute | 0 | Local Docker Compose and CI runners |
| Storage | 0 | A local named volume |
| Network / Egress | 0 | Loopback ports only |
| Third-party Services | 0 | None |
| **Total** | **0** | No cloud deployment |

## Compute Costs

| Component | Service | Instance / SKU | Quantity | Unit Cost | Monthly Cost | Scaling Trigger |
|-----------|---------|---------------|----------|-----------|-------------|----------------|
| postgres | Local Docker Compose | `postgres:16-alpine` | 1 | 0 | 0 | not applicable |
| CI | GitHub Actions | `postgres:16` service container in one job | 1 | adds a few seconds per run | 0 | not applicable |

## Storage Costs

| Store | Service | Capacity | Unit Cost | Monthly Cost | Growth Rate |
|-------|---------|----------|-----------|-------------|------------|
| `canvas_documents` | Local `pgdata` volume | Under 1 MB for a 2,000-sticky canvas | 0 | 0 | One row per canvas |

## Network / Egress Costs

| Path | Volume | Unit Cost | Monthly Cost |
|------|--------|-----------|-------------|
| Not applicable | 0 | 0 | 0 |

## Third-party Services

| Service | Purpose | Pricing Model | Estimated Usage | Monthly Cost |
|---------|---------|--------------|----------------|-------------|
| Not applicable | Not applicable | Not applicable | 0 | 0 |

## Assumptions

1. One row stores one canvas. The size estimate is about 1 KB per 10 stickies, so a 2,000-sticky canvas stays under 1 MB.
2. The team runs no cloud deployment in this feature. A later feature records any hosting cost.

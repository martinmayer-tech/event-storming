# Cost Model - Offline editing, latency, and scale

**Feature:** 0000006-sync-resilience
**Version:** 0.6.0

> The feature runs locally and in CI only. It adds browser storage on each user's device and CI test time. No cloud spend applies.

## Summary

| Category | Estimated Monthly Cost | Notes |
|----------|----------------------|-------|
| Compute | 0 | CI runners run the new tests in the existing jobs |
| Storage | 0 | Local copies sit in each user's browser IndexedDB |
| Network / Egress | 0 | Loopback ports only. The awareness heartbeat adds small messages. |
| Third-party Services | 0 | No new service |
| **Total** | **0** | No cloud deployment |

## Compute Costs

| Component | Service | Instance / SKU | Quantity | Unit Cost | Monthly Cost | Scaling Trigger |
|-----------|---------|---------------|----------|-----------|-------------|----------------|
| CI Performance job | GitHub Actions | Existing runner, 20-client latency test in two modes | 1 | adds about 1 minute per run | 0 | not applicable |
| CI Vitest job | GitHub Actions | Existing runner, 100 convergence seeds | 1 | adds under 1 minute per run | 0 | not applicable |
| sync-server | Local Docker Compose | Existing container. Relays one awareness message per client every 4 s. | 1 | 0 | 0 | not applicable |

## Storage Costs

| Store | Service | Capacity | Unit Cost | Monthly Cost | Growth Rate |
|-------|---------|----------|-----------|-------------|------------|
| Local canvas copies | Browser IndexedDB on the user's device | One Yjs document per subject and canvas, compacted after 500 updates | 0 | 0 | One database per canvas opened, until sign-out |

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
3. Browser storage quotas hold a canvas copy. A canvas of 1,000 stickies stays well under the quota.

---
title: "ADR 0166: Terraform for Lightsail"
summary: "Terraform creates one Lightsail server in London with a closed firewall, a static address, and daily snapshots."
status: "accepted"
component: "e2e"
version: "0.1.0"
---
# ADR-0166 - Terraform for Lightsail

**Feature:** 0000149-aws-terraform
**Decided by:** agent
**Date:** 2026-12-20T10:35:54Z

## Context

The human asked for infrastructure as code with Terraform or an AWS SDK. One small server costs least on Lightsail, at 24 US dollars a month for 4 GB of memory. London is the closest AWS region to Manchester.

## Decision

- `deploy/aws` describes the server, its static address, its firewall, its daily snapshots, and its DNS records.
- SSH opens to one small address range, which the person must give.
- A change of the size, the image, or the first-boot script never replaces a running server, because that would delete its canvases.
- Terraform installs Docker and stops there. `deploy/server` holds the app and its secrets, so the Terraform state holds none.
- CI checks the files with a mock of AWS, and no test holds AWS credentials.

## Alternatives Considered

| Alternative | Pros | Cons | Why Rejected |
|-------------|------|------|-------------|
| Scripts with an AWS SDK | One language for the whole repository | It shows no plan, and the project must track what exists | Terraform shows each change before it happens |
| EC2 with its own network | More control | More parts, and a higher price for the same memory | One server needs no network of its own |
| Run the app from Terraform too | One command for everything | Every secret of the app would sit in the Terraform state | The scripts keep the secrets on the server |

## Consequences

**Positive:**
- One command creates the server, and one removes it.
- A test compares the firewall with the ports that the app opens.

**Negative:**
- The state file sits on the machine of the person who deploys.
- No test has created a real server.

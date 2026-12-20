# Verification Report - 0000149-aws-terraform

## Started

- A clean clone of the commit ran the full suite with PostgreSQL 16. Terraform 1.17.3 checked the files in a container, with a mock of AWS.

## Criteria

| Criterion | Method | Outcome | Evidence |
|-----------|--------|---------|----------|
| AC-1: the plan holds the right server | Terraform test | verified | server.tftest.hcl: a 4 GB server in London with a daily snapshot, and four DNS records when a zone exists |
| AC-2: the firewall matches the app | Vitest and Terraform test | verified | server.test.ts: the firewall equals the ports of the Compose files. server.tftest.hcl: SSH is open to the given range alone. |
| AC-3: bad values stop early | Terraform test | verified | server.tftest.hcl: the plan refused a private key, a URL as the domain, and SSH for everyone |

# Security Report - 0000149-aws-terraform

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The state file sits on one machine | deploy/aws | low | It holds no secret, and Git ignores it |

- No test and no file holds an AWS credential.
- SSH never opens to more than 256 addresses.

## Risk register cross-check

- R-001 (A change replaces the server and deletes its canvases): mitigated. Terraform ignores such changes, and the guide says to read the plan.
- R-002 (A person commits the state or the values): mitigated. Git ignores both, and neither holds a secret.

## Overall risk

Low. No critical or high finding.

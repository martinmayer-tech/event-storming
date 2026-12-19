# Security Report - 0000138-nginx-upgrade

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| Nobody is told when a newer nginx release fixes a fault | `src/canvas-web/Dockerfile` | low | The dependencies document asks for a new number with each security fix. |

- The image serves static files and holds no secret.

## Risk register cross-check

- R-001 (The new image serves a path in another way): mitigated. The probe read the page, an asset, and two deep links.

## Overall risk

Low. No critical or high finding.

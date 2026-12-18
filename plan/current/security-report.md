# Security Report - 0000128-clean-clone-baseline-install

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|-----------|
| The baseline install fetches packages from the registry | `product.yml` `baselineCommand` | Low | `--frozen-lockfile` pins each version and integrity hash in `pnpm-lock.yaml` |

- Injection points: none. The command is a committed constant. No user input reaches it.
- Credential handling: none added.
- Path traversal: the repo test reads a fixed path, `product.yml`.
- Dependency risk: no new dependency. This run leaves `pnpm-lock.yaml` as it was.
- Data exposure: none.

## Risk register cross-check

- R-001 (install fails offline): open. The build log fallback remains.

## Overall risk

Low. No critical or high finding.

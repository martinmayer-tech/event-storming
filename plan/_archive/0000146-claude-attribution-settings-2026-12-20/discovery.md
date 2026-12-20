---
title: "Discovery - 0000146-claude-attribution-settings"
summary: "Raw findings before the self-check for Agent attribution settings."
---
# Discovery - 0000146-claude-attribution-settings

> Raw findings only. Decisions belong in `design.md`, and the self-check record in `build-log.md`.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `plan/_archive/` holds earlier features |
| Git pre-flight | `feat/0000146-claude-attribution-settings` at `origin/main` after PR #151 |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.24.97`.
- The `ravintio` commit check refuses attribution lines in commits and pull requests.
- `attribution.sessionUrl` controls the session link, as the Claude Code settings page states.
- `.gitignore` ignores `.claude/`, and a negation must come after that line.
- The pack setup adds `.claude/` to `.gitignore` again when the exact line is missing, so the line stays.
- Backlog: pulled in 0000146. The other entries serve later rows.
- Repo instructions: none.

---
title: "Discovery - 0000225-hooks-both-sets"
summary: "Raw discovery-pass findings: what the orchestrator knew before coaching began."
---
# Discovery - 0000225-hooks-both-sets

> Created at the start of discovery (P0), before the first coaching question, in every adoption mode.
> Raw findings only. Decisions belong in `design.md`, the Q&A audit trail in `build-log.md`.
> Unreadable signal: say so, and coaching proceeds.

## Header (all modes)

| Field | Value |
|-------|-------|
| Adoption mode detected | `standard-iterative` |
| Detection signal | `source in src/ beside plan/_archive/` |
| Git pre-flight | `feat/0000225-hooks-both-sets, cut from origin/main at 3c25802b, row 0000224 merged` |
| Skills inbox | `empty` |
| Track | `light` |

## Mode Findings

### Standard Iterative

- Current version (`product.yml`): `0.61.0`. The `e2e` component is at `0.54.0`.
- Prior features (`plan/_archive/`): 0000223 added the secret scan hooks in `.githooks/` (ADR-0224). 0000224 moved the pack to upstream d2ee79b.
- Constraining ADRs (unless superseded): ADR-0224, secret scanning with gitleaks.
- Component / data-ownership map (`docs/`): `src/e2e/` owns the repository tests, `secret-hooks.test.ts` among them.
- Setup finding: `ravintio-north-star/setup.sh` runs `git config core.hooksPath ravintio-north-star/hooks` on every run, in `activate_guardrails`. No flag skips it.
- Doctor finding: `install-lifecycle.mjs` passes only when `git config --get core.hooksPath` is `ravintio-north-star/hooks`.
- Git finding: a value in `.git/config.worktree`, with `extensions.worktreeConfig` on, wins over the value in `.git/config`. Git 2.54 honours it at repository format 0.
- The pack hooks: `pre-commit` checks prose and plan presence, `pre-push` checks branch completeness and ignores standard input, and `commit-msg` checks the message.

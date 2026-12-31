# Acceptance evidence - 0000225-hooks-both-sets

## Checks

- `secret-hooks.test.ts`: 11 of 11 pass. `coverage-counts.test.ts`: 6 of 6 pass.
- `tsc -p src/e2e` and `eslint` on the test file exit 0.
- `prose-check.mjs check` exits 0 on every changed Markdown file.
- In this checkout, `git config core.hooksPath ravintio-north-star/hooks` as setup runs it leaves `git rev-parse --git-path hooks` at `.githooks`.
- Each commit of this branch ran the real gitleaks scan and then the pack `pre-commit`. The pack hook refused one commit on a docs word limit.
- `setup.sh claude-code --doctor` passes 20 checks and flags one: `core.hooksPath is not ravintio-north-star/hooks`. ADR-0225 explains why.

## Docs edit pass

One cycle over the README section, ADR-0225, and the coverage row against `writing-standards.md`. The final `prose-check.mjs check` exits 0.

## Criteria

| Criterion | Outcome | Evidence |
|-----------|---------|----------|
| REQ-001 AC-1: all three pack hooks run | pass | `src/e2e/repo/secret-hooks.test.ts:127`, `.githooks/pre-commit:9`, `.githooks/commit-msg:5` |
| REQ-001 AC-2: a secret still blocks | pass | `src/e2e/repo/secret-hooks.test.ts:134` |
| REQ-001 AC-3: both get the refs | pass | `src/e2e/repo/secret-hooks.test.ts:139`, `.githooks/pre-push:21`, `.githooks/pre-push:23` |
| REQ-002 AC-1: setup keeps the hooks | pass | `src/e2e/repo/secret-hooks.test.ts:171`, `.githooks/install.sh:10` |
| REQ-002 AC-2: install turns them on | pass | `package.json:11`, `src/e2e/repo/secret-hooks.test.ts` "turns on with pnpm install" |

# Acceptance evidence - 0000227-dns-cname-guide

## Checks

- `prose-check.mjs check` exits 0 on every changed Markdown file.
- `docs-check.mjs check` and `docs-check.mjs ship --base origin/main` exit 0.
- The full suite did not run locally, because `pnpm` is not on PATH. CI runs it.

## Docs edit pass

One cycle over the guide, the report, ADR-0227, and ADR-0230 against `writing-standards.md`. The final `prose-check.mjs check` exits 0.

## Criteria

| Criterion | Outcome | Evidence |
|-----------|---------|----------|
| REQ-001 AC-1: setup | pass | `deploy/server/README.md:27` |
| REQ-001 AC-2: rebuild | pass | `deploy/server/README.md:479` |
| REQ-001 AC-3: no stale claim | pass | The search for the old wording in the guide and the report finds nothing |

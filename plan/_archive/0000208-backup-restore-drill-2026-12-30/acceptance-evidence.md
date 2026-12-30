# Acceptance Evidence - 0000208-backup-restore-drill

1. Checks: eslint exit 0, and tsc exit 0 in five packages. Unit tests passed in every package. Self-corrections: 2.
2. Security: no open finding. See `security-report.md`.
3. Execution: a page that names an older epoch gets `restored`, deletes its copy, and reloads. The next load shows the notice once.
4. Search evidence: `drill.test.ts`, `offsite.test.ts`, both `restore-epoch.test.ts` files, and `restored-notice.test.tsx`.
5. Docs edit pass: 1 cycle inline. `prose-check.mjs` and `docs-check.mjs` exit 0.
6. Scope changes: the notice after a restore reload joined in the final pass.

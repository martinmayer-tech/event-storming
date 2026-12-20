# Acceptance Evidence - 0000150-azure-backup

1. Checks: lint exit 0, typecheck exit 0, build exit 0, archetype gates none installed. Clean-clone full suite: 1,369 passed, 0 new failures, 0 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. Three low findings remain, and the files limit each.
3. Execution: The rehearsal encrypted a backup, copied it to an emulator of Azure Storage, and restored both databases from it. No test used a real Azure account.
4. Search evidence: `pnpm` was not on `PATH`. The run used `npx pnpm@10.28.0`.
5. Docs edit pass: 1 cycle inline, `prose-check.mjs` exit 0.

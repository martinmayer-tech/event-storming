# Acceptance Evidence - 0000128-clean-clone-baseline-install

1. Checks: library audit clean, lint exit 0, e2e typecheck exit 0, archetype gates none installed. Clean-clone full suite: 1,183 passed, 0 failed, 0 inherited. Self-correction cycles: 0.
2. Security: no critical or high finding. One low finding, mitigated by the frozen lockfile.
3. Execution: `baseline-command.mjs` prints the install-first command (AC-1). The clean-clone run of that command on HEAD exits 0 (AC-2). Before the fix the same run exited 1. Coverage: AC-1 in `src/e2e/repo/baseline-command.test.ts:16`. AC-2 by execution.
4. Search evidence: no program reported missing.
5. Docs edit pass: 9 changed docs, 1 cycle inline, `prose-check.mjs` exit 0.

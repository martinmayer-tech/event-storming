# Build report - 0000211-rename-agent-tokens

**Run speed:** standard

## Phases

| Phase | Agents | Model tier | Wall clock (min) | Wall clock (s) | Parallel batches |
|-------|--------|------------|------------------|----------------|------------------|
| P0 Discovery | 0 | primary | 0 | 12 | 0 |
| P1 Plan | 0 | primary | 0 | 19 | 0 |
| P2 Implement | 0 | primary | 51 | 3107 | 0 |
| P3 Validate and Accept | 0 | primary | 0 | 1 | 0 |
| P4 Ship | 0 | primary | 16 | 975 | 0 |

- The P4 time is provisional. `post-squash.mjs` closes it at the PR's close time.

# Build report - 0000211-rename-agent-tokens

## Agent assessment

- Scope: four rows in one run. 0000211 renames agent tokens and clips long names on stickies. 0000212 fixes the Chat panel without the proximity service. 0000213 shows the version. A second agent built 0000214, direct and group chat and voice.
- Scope changes: the coordinator added 0000212, 0000213, and then 0000214 after the run started. A renamed agent's long name also wrapped the top bar, so the agent chip clips it too.
- Known limits: the Agent tokens page specs fail on this machine, because the local team API refuses. The existing 0000201 spec fails the same way, so CI decides.
- CI on the pull request: the firefox job failed three times while installing the browser, because the apt mirror ran slow. A rerun passed. The last CI run took 6 minutes 9 seconds.
- Parallelism: two agents shared one branch and one folder. Each staged only its own hunks, and they passed each shared file by message.
- Self-corrections: 3. P1 closed before the requirements reached a commit, and P3 opened after its reports did. A stash, run to compare tsc on main, could have taken the other agent's work. It held only the lead's file that time.
- Stops: none.
- Inherited failures: none. One canvas-web snapshot test failed once in a full run, and passes alone and on main.
- Improvement: commit the requirements before P1 closes. Never stash in a shared folder.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | 29 (run 52799211055) | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 14 | 0 |

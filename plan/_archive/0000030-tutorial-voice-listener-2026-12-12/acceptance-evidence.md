---
title: "Acceptance Evidence - 0000030-tutorial-voice-listener"
summary: "Checks, security, execution, and docs evidence for the voice step with a listener."
---
# Acceptance Evidence - 0000030-tutorial-voice-listener

## Checks

| Check | Result |
|-------|--------|
| Library audit | The TypeScript prefer-avoid list names no installed library. The run adds no library. |
| Semantic coverage | 6 of 6 criteria map to a named test. See the table below. |
| Lint | `pnpm lint` exit 0 |
| Type check | `pnpm typecheck` exit 0 |
| Tests, clean clone | 971 passed, 1 skipped, 0 failed. No new failure against `baseline-failures.md`. |
| Browser tests | `pnpm test:e2e`: 38 passed |
| Build | `pnpm build` succeeded |
| Archetype gates | None installed, exit 0 |
| Dependency audit | `pnpm audit --audit-level high`: no known vulnerability |
| Self-correction cycles | 0 in P3. P2 logged 1 rework on REQ-002. |

## Coverage

| Criterion | Test |
|-----------|------|
| REQ-001 AC-1, AC-2, AC-3 | `src/canvas-web/test/voice-manager.test.ts`, describe `0000030 req-001-heard-state` |
| REQ-002 AC-1, AC-2 | `src/canvas-web/test/tutorial.test.ts`, `src/canvas-web/test/tutorial-panel.test.tsx`, and `src/canvas-web/test/voice-manager.test.ts` (`isVoiceHeard`, `onceVoiceHeard`) |
| REQ-002 AC-3 | `src/e2e/tests/tutorial.spec.ts`, test `0000030 req-002-voice-step-check AC-3` |

## Security

- No critical, high, or medium finding. Overall risk: low. See `security-report.md`.
- The check reads local RTCP stats at `src/canvas-web/src/voice.ts:146`, so a peer can't forge it.

## Execution

- Two Chromium contexts with fake media ran against the local sync server, Vite page, and Keycloak.
- Joining alone kept the step open. A muted learner with a linked listener kept it open.
- Mute off completed the step in 88 ms. **Leave voice** kept it complete, and **Next** stayed enabled.
- A second person in voice completed the step inside the 10 s limit.
- `not-verifiable` in a browser: a failed stats call and a video report (REQ-001 AC-2), and the stopped poll (REQ-001 AC-3). A page can't force a `getStats` failure or count stats calls. The unit tests cover each one.

## Search evidence

- No report named a missing program.

## Docs edit pass

- Changed docs: `README.md`, ADR-0041, ADR-0043, `docs/decisions-index.md`, the changelog, and the canvas-web and e2e coverage and contract docs.
- 1 cycle with 8 edits. `prose-check.mjs check` exit 0.

---
title: "Risk: E2E and Performance Suites"
summary: "Risks that the e2e package carries."
status: "active"
version: "0.3.0"
---
# Risk - E2E and Performance Suites

**Component:** e2e
**Risk level:** medium

## Risks

| ID | Description | Likelihood | Impact | Mitigation |
|----|-------------|------------|--------|------------|
| E2E-R1 | The CI gate fails on runner noise | medium | medium | The suite takes the median of 9 trimmed-mean runs. The sync median pools 180 samples, and a 1 ms floor absorbs localhost noise. Raise the run count first if the gate flakes. |
| E2E-R2 | The agent cannot run the GPU suite on a MacBook, so the 60 fps result stays unverified | high | medium | The agent runs the command with software rendering to prove it works. The report then fails as a software renderer. A maintainer runs `pnpm perf:gpu` on a MacBook. |
| E2E-R3 | Nine runs do not remove enough runner noise, and the 10% window is too narrow | medium | medium | Raise the run count first. Widen the window only through a new decision record. |
| E2E-R4 | The baseline holds a slow value from a different renderer | low | medium | The file records the renderer and the commit. A maintainer re-records it on the CI runner. |

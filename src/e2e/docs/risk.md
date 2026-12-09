---
title: "Risk: E2E and Performance Suites"
summary: "Risks that the e2e package carries."
status: "active"
version: "0.5.0"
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
| E2E-R5 | Keycloak start-up adds 20 to 40 s to each run and a failure point | high | low | Start it first with `docker compose up -d --wait keycloak`. CI waits on its health endpoint. |
| E2E-R6 | The test realm holds fixed passwords and turns brute-force protection off | high | low | Compose binds Keycloak to the loopback address. The README marks the realm as test-only. |
| E2E-R7 | Sign-in steps add noise to the performance suites | medium | medium | The suites sign in before the timed steps. Node clients use the password grant. |

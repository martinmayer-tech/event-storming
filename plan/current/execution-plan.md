# Execution Plan - Playwright browser coverage

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000123-playwright-browser-coverage
**Version:** 0.24.75
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-playwright-browser-coverage.md](requirements/req-001-playwright-browser-coverage.md) | The suite runs in Chromium, Firefox, and WebKit |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Coverage | Browser engines the suite runs | 3 | Config test and the Playwright run |
| NFR-002 | Cost | Extra CI end-to-end time | 5 minutes at most | CI run time |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  CI[CI end-to-end job] --> Install[install chromium, firefox, webkit]
  Install --> Run[playwright test]
  Run --> C[chromium: all specs]
  Run --> F[firefox: all but the fake microphone tests]
  Run --> W[webkit: all but the fake microphone tests]
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | `offline.spec.ts`, `keyboard.spec.ts`, `pan-zoom.spec.ts`, `voice.spec.ts`, `tutorial.spec.ts` | U1 |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found. No test reads `ci.yml`. | U1 |
| New test file | U1 adds `src/e2e/repo/browser-projects.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `7ce3d17`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/e2e/playwright.config.ts` | d006896 | U1 |
| `src/e2e/tests/voice.spec.ts` | 7ab843d | U1 |
| `src/e2e/tests/tutorial.spec.ts` | 25acfe4 | U1 |
| `src/e2e/tests/offline.spec.ts` | 698348d | U1 |
| `src/e2e/tests/keyboard.spec.ts` | b6fa8f4 | U1 |
| `src/e2e/tests/pan-zoom.spec.ts` | b6fa8f4 | U1 |
| `src/e2e/repo/browser-projects.test.ts` | new | U1 |
| `.github/workflows/ci.yml` | 836be83 | U1 |
| `src/e2e/docs/test-coverage.md` | 7ce3d17 | U1 |
| `src/e2e/docs/quirks.md` | 7ab843d | U2 |
| `src/e2e/component.yml` | 7ce3d17 | U2 |
| `README.md` | 7ce3d17 | U2 |
| `docs/component-registry.md` | 7ce3d17 | U2 |
| `docs/dependency-graph.md` | 7ce3d17 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Three browser projects (e2e and CI, REQ-001)

- The config test, the projects, the spec fixes, the CI install, and the coverage counts.

### U2 - Living docs

- The quirks, the manifest, the README, and any doc the ship check names.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/e2e/playwright.config.ts`, `src/e2e/tests/*.spec.ts`, `src/e2e/repo/browser-projects.test.ts`, `.github/workflows/ci.yml`, `src/e2e/docs/test-coverage.md` | 1 | The only code unit | ports 1234 and 5173 |
| U2 | U1 | `src/e2e/docs/quirks.md`, `src/e2e/component.yml`, `README.md`, `docs/component-registry.md`, `docs/dependency-graph.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- GitHub runners reach the Playwright download hosts. See A-001 in the risk register.

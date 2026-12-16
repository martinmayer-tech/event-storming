# Execution Plan - Facilitator usability kit

> Every requirement traces to a user story or an acceptance criterion.

**Feature:** 0000125-facilitator-usability-kit
**Version:** 0.24.78
**Status:** active

## Active Skills

| Skill | Scope | Purpose |
|-------|-------|---------|
| none | plan | No capability skill applies |

## Functional Requirements Directory

| File | Requirement |
|------|------------|
| [req-001-facilitator-usability-kit.md](requirements/req-001-facilitator-usability-kit.md) | A plan, a script, and a findings template for usability sessions |

## Non-Functional Requirements

| ID | Category | Requirement | Target | Measurement |
|----|----------|------------|--------|-------------|
| NFR-001 | Coverage | Tutorial step ids the script names | 23 of 23 | Guard test |
| NFR-002 | Privacy | Personal fields in the findings template | 0 | Review in P3 |

## API Summary

No route change.

## Data Model Summary

No stored data changes.

## Component Interactions

```mermaid
flowchart LR
  Steps[TUTORIAL_STEPS] --> Guard[guard test]
  Script[docs/usability/session-script.md] --> Guard
```

## Test impact

| Cause | Test | Unit |
|-------|------|------|
| Behaviour change | none found | none |
| Output change | none found | none |
| Path move | none found | none |
| Workflow job or step edit | none found | none |
| New test file | U1 adds `src/canvas-web/test/usability-kit.test.ts`. | U1 |
| Diff reader | none found | none |
| Hook change | none found | none |

## Branch-point reads

Read from `origin/main` at `0299092`.

| File | Commit read | Unit |
|------|-------------|------|
| `src/canvas-web/test/usability-kit.test.ts` | new | U1 |
| `docs/usability/test-plan.md` | new | U1 |
| `docs/usability/session-script.md` | new | U1 |
| `docs/usability/findings-template.md` | new | U1 |
| `src/canvas-web/docs/test-coverage.md` | 807107f | U2 |
| `src/canvas-web/component.yml` | 807107f | U2 |
| `README.md` | 0299092 | U2 |

## Units

Each test goes RED before its code goes GREEN.

### U1 - Kit and guard test (canvas-web, REQ-001)

- The guard test, then the three kit files.

### U2 - Living docs

- The README link, the canvas-web manifest, and the coverage counts.

## Concurrency plan

| Unit | Depends on | Writes | Batch | Sequential reason | Shared resources |
|------|-----------|--------|-------|-------------------|------------------|
| U1 | none | `src/canvas-web/test/usability-kit.test.ts`, `docs/usability/*.md` | 1 | The only code unit | none |
| U2 | U1 | `README.md`, `src/canvas-web/component.yml`, `src/canvas-web/docs/test-coverage.md` (living docs unit) | 2 | Needs U1 | none |

- `pnpm-lock.yaml`: no unit changes it.

## Assumptions

- Five facilitators per round. See A-001 in the risk register.

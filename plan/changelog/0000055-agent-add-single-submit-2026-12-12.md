# Changelog (0000055-agent-add-single-submit, 12 DEC 2026)

**Feature:** Single submit for Add agent and Invite
**Version:** 0.24.10 (canvas-web 0.24.10)
**PR:** [#57](https://github.com/martinmayer-tech/event-storming/pull/57). The north-star skill sets the link in its post-merge commit.

## What changed

- The Agents section of the Share panel runs one issue or revoke at a time. It sets `aria-busy` while a request runs.
- The Share panel runs one invite, withdraw, or remove at a time.
- While a request runs, a second submit or click sends nothing.
- ADR-0071 records the decision.

## Why

A double click on **Add agent** issued two agent tokens and showed only the second secret. The first token stayed valid, and nobody had seen its secret.

## Deviations

- None.

## Validation results

- The clean clone passed 1077 tests and skipped 1. Playwright passed 40.
- A browser check double clicked **Add agent**. The old code issued 2 tokens. The new code issued 1.

## Skipped phases

None.

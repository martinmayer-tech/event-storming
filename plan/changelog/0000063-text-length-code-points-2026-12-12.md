# Changelog (0000063-text-length-code-points, 12 DEC 2026)

**Feature:** Text limits in code points
**Version:** 0.24.18 (agent-mcp 0.16.4, canvas-web 0.24.18)
**PR:** [#65](https://github.com/martinmayer-tech/event-storming/pull/65). The north-star skill sets the link in its post-merge commit.

## What changed

- The MCP `send_chat` tool counts chat text in code points after a trim, as the server does.
- The **Agent name** field drops `maxLength`. **Add agent** counts the trimmed name in code points and names the limit past 64.
- ADR-0079 records the decision.

## Why

- The MCP tool refused 500 characters with spaces around them, which the server accepts.
- The **Agent name** field counted UTF-16 units, so it cut an emoji name at 32 emoji.

## Deviations

- Discovery assumed zod counts UTF-16 units. The P3 probe showed zod 4.6 counts code points, so emoji chat text already passed. The run's documents now name the untrimmed count as the MCP defect.

## Validation results

- The clean clone passed 1114 tests and skipped 1. Playwright passed 40.
- A browser and MCP probe confirmed each fix on the new code and each defect on the old code.

## Skipped phases

None.

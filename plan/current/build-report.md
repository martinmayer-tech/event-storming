# Build Report - 0000171-book-notation

**Run speed:** standard

## Agent assessment

- Parallelism: none.
- Self-corrections: 3.
- The first opportunity green sat too close to the hotspot in lightness, a ratio of 1.38. A lighter green gives 1.57.
- A browser shot showed the edit form's kind options with row borders. The options now keep the option look.
- security-headers.spec.ts found the hidden rail guide in a list item. The guides now sit outside the list.
- Stops: none.
- Inherited failures: 19 Playwright tests fail on this machine on main too. They call port 1234, need the other stack's sign-in theme, or need fake media flags. CI runs them on its own stack.
- The Docker stack on ports 5173, 1234, and 8080 belongs to another checkout. The agent stopped nothing in it and started no container.
- Playwright ran in Chromium only, because Firefox and WebKit aren't installed here.
- The agent ran no local perf pair. The CI Performance gate measures the change.

## Workflow governance

| Metric | Value | Threshold | Result |
|--------|-------|-----------|--------|
| Rework loops per requirement (highest) | 0 | 2 | ok |
| `Blocked:` stops | 0 | 1 | ok |
| Mid-pipeline design changes | 0 | 1 | ok |
| Human corrections at gates | 0 | 2 | ok |
| Longest CI run (seconds) | not measured | 420 | ok |

Breaches: 0. The gate reports and does not block. Counts come from marker lines only.

## Dispatch by class and tier

| Class | Tier | Units | Rework |
|-------|------|-------|--------|
| code | inline | 4 | 0 |
| test | inline | 1 | 0 |

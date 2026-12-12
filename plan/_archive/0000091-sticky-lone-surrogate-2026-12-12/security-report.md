---
title: "Security Report - 0000091-sticky-lone-surrogate"
summary: "Security review of the sticky lone surrogate check."
---
# Security Report - 0000091-sticky-lone-surrogate

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| None. The check refuses more input and changes no stored data. | `src/board-model/src/schema.ts:39` | Low | Not applicable |

## Areas checked

- Injection points: none new. The regex has no nested quantifier, so its run time stays linear in the 500-unit text.
- Credential handling: none touched.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The refusal reason names the rule, not the text.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: mitigated. Yjs never carries a lone surrogate, so the update check never meets one.

---
title: "Security Report - 0000097-web-display-name-code-points"
summary: "Security review of the code point cut of the web display name."
---
# Security Report - 0000097-web-display-name-code-points

## Findings

| Finding | Location | Severity | Mitigation |
|---------|----------|----------|------------|
| A name of 64 astral code points holds up to 128 UTF-16 units in the menu. | `src/canvas-web/src/auth.ts:97` | Low | React escapes the text, and the menu already held 64 units |

## Areas checked

- Injection points: none new. React renders the name as text.
- Credential handling: none touched. The cut reads only the `preferred_username` claim.
- Path traversal: none.
- Dependency risk: none. No package changed.
- Data exposure: none new. The menu shows the signed-in person their own name.

## Overall risk

Low. No critical or high finding.

## Top actions before production

- None.

## Risk register cross-check

- R-001: open, low. The menu holds a longer name of wide characters.

# Security Report - 0000205-formats-that-guide

## Findings

None open.

## Checks

- The `guideDone` key sits in the workshop root, which only an owner changes. The update check takes only a list of distinct known step ids, at most 14 long.
- The guide reads board data and never writes it. No route writes a tick, and the workshop route only reads it.
- The guide, the hints, and the soft notes show fixed text with counts and format names. They show no sticky text.
- The summary keeps its untrusted data line, and the format rule tells agents to call `set_format` only when a person chooses it.
- `formatNote` reads the format after a write. A failed read gives no note and never fails the write.

## Residual risk

- An agent could still call `set_format` against the rule. A person sees the switch at once in every open browser and can switch back.

## Overall risk

Low. No critical, high, or medium finding.

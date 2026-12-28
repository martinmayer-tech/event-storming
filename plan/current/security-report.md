# Security Report - 0000193-pivotal-events-and-formats

## Findings

None open.

## Checks

- The format routes reuse the phase route checks: the same roles, the 4,096 byte body cap, and one known key only.
- The deprecated `pivotalLabel` stores nothing, so no label text reaches the board from an agent.
- A non-string `pivotalLabel` still gets 400, and the field still needs a domain event.
- The schema check still validates old stored labels, so an old client cannot write a control character there.
- The lane shows sticky text as plain text through React, with no HTML.
- The board summary still cleans sticky text in the span lines, and the MCP descriptions still mark sticky text as untrusted.
- The change adds no dependency.

## Residual risk

- The deprecated aliases widen the API surface until a later decision removes them.

## Overall risk

Low. No critical, high, or medium finding.

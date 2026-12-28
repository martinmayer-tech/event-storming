# Security Report - 0000176-book-tutorial

## Findings

None open.

## Checks

- The update check accepts `rephrase` only as true and `glossary` only as a known kind. Every other value fails, as for the other flags.
- The `askedMissing` workshop key accepts only true. Only an owner changes the workshop root, because the server's writer rule covers every key of it.
- A template is plain data in the app. The page reads only the template id from the address and checks it against the known list.
- The template id holds no personal data. The new canvas address drops the query at once.
- The seed applies only to an empty board, and only on a page that may edit. A failed apply writes nothing.
- The tutorial progress record gains counts and flags only. It holds no sticky text, as ADR-0038 requires.
- The new MCP field descriptions keep the untrusted-text warning of the sticky tools.
- The change adds no dependency and no script or style source, so the content security policy holds.
- The CI change adds a matrix shard only. It adds no secret and no new action.

## Overall risk

Low. No critical, high, or medium finding.

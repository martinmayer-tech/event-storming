# Security Report - 0000204-emoji-reactions

## Findings

None open.

## Checks

- The update check refuses a change to another person's `reactions` entry, from an owner too. It refuses a viewer's change even on a writable connection.
- A REST write has no writer, so the check refuses any REST change to the root. No route or tool writes a reaction.
- `reactionsReason` refuses an entry that is not a map of sticky ids to distinct, known reaction ids. It caps a person at 500 stickies, and the root holds at most 1,000 entries.
- The root stores reaction ids, never free text. The renderer writes only emoji from the fixed table, and the names in a pill's title come from the server's `people` root.
- The hide setting sits in the workshop root, which only an owner changes.

## Residual risk

- Reactions travel in the shared document. A member who reads it can see who reacted, even while the app hides them during a vote. ADR-0206 records this, as ADR-0191 does for ballots.
- A deleted sticky's reactions stay in its people's entries until they toggle them. They count toward the cap of 500.

## Overall risk

Low. No critical, high, or medium finding.

# REQ-008: Tokens end after a chosen time, and the Share panel copies the board id and name

## Acceptance criteria

- AC-1: board and team tokens take an **Ends after** choice of 6 hours to 12 months, with 7 days as the default. The server takes hours from 6 to 8760, a named choice, or the old days field.
- AC-2: 60 and 90 days show a caution note. 6 and 12 months show a warning that screen readers announce.
- AC-3: token lists show the time left. The admin page highlights tokens with more than 90 days left.
- AC-4: the Share panel shows the board id with a copy icon, and a separate copy icon copies the board name.

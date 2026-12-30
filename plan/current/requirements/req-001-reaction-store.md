# REQ-001: Each person's reactions live in their own root entry

## Acceptance criteria

- AC-1: a `reactions` root maps each subject to the stickies they reacted to, with the reactions on each.
- AC-2: the reactions are 👍, 👎, ❤️, 😂, 😮, ❓, and 🔥. A person gives each one at most once per sticky, and a second toggle removes it.
- AC-3: the board-model check refuses an entry that is not a map of sticky ids to known reactions, or that holds too many stickies.
- AC-4: the sync server lets a person change only their own entry. It refuses a viewer and any REST change.

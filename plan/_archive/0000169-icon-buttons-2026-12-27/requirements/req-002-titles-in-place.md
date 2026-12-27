# REQ-002: A press on a title renames it in place

The canvas name opened only through its **Rename** button, with **Save** and **Cancel** beside the field. The home page offered no rename.

## Acceptance criteria

- AC-1: a press on the canvas name in the board's top bar turns it into a text field in its place. The pencil does the same from the keyboard.
- AC-2: Enter or a blur saves the name, and Escape leaves it as it was. A refused name shows the rule on Enter, and a blur leaves the old name.
- AC-3: a viewer sees the name as plain text, with no pencil and no field.
- AC-4: a press on a home card's name renames the canvas in place through the name route, and does not open the card. The rest of the card still opens it.
- AC-5: a refused rename on the home page puts the old name back with an alert.
- AC-6: a viewer, and a person with a pending invite, get no rename on the home page.

## Out of scope

Sticky editing on the board, which ADR-0184 owns, keeps its behaviour.

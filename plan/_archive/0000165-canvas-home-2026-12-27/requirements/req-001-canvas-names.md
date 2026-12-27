# REQ-001: Each canvas has a name

A board showed its id, and a person had no word for a canvas but its link.

## Acceptance criteria

- AC-1: a canvas with no name reads "Untitled canvas", and the server stores the name with the canvas.
- AC-2: an editor, an owner, or an editor token renames a canvas through the REST route and the MCP tool. A viewer and a viewer token get `403 read-only`.
- AC-3: the server trims a name and refuses one that is empty, longer than 80 code points, or holds a control character. It refuses a forged Yjs write of a bad name too.
- AC-4: the canvas file carries the name, and an import names only a canvas with no name of its own.

## Out of scope

Renaming from the home page. Name history in the History panel.

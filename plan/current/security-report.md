# Security Report - 0000175-arrow-voting

## Findings

None open.

## Checks

- The update check reads the writer from the verified connection context, never from the update. Only an owner changes the `workshop` root.
- A person changes only the ballot and pins under their own subject. An owner may also clear another person's ballot, and nothing else.
- No client changes the `people` root. The server writes each name from verified token data, and a bad name reads `Someone`.
- A REST write may not touch any workshop root, so an agent token can't change the facilitator state or a ballot.
- The server relays a follow-view only from the owner whom the workshop names as narrator. It caps each message at 200 bytes, checks every field, and allows 40 per 4 s per connection.
- The `self` message holds the connection's own subject, name, and role, and never an email.
- The workshop route checks the token, canvas, and role as the other read routes do. It gives vote results only after the reveal.
- Ballots travel in the shared document. A member who reads the raw document can see them before the reveal. ADR-0191 records this, and the app and the docs call the votes hidden, not secret.
- A sticky's author is a subject. The canvas file leaves it out, so an export never carries a subject to another canvas.
- Names and sticky text draw as PixiJS text, and the panels render them as text, never as HTML.
- The `get_workshop` description marks the result text as untrusted data, as the other tools do.
- The change adds no dependency and no script or style source, so the content security policy holds.

## Overall risk

Low. No critical, high, or medium finding.

# Security Report - 0000206-live-cursors-and-locks

## Findings

None open.

## Checks

- The awareness hook still re-encodes each state and drops every unknown field. It keeps `cursor` and `editing` only when their shapes and sizes pass board-model's parsers.
- `editing` takes at most 100 ids, each at most 64 letters, digits, or hyphens, and one of three modes. A cursor must sit within the board bounds.
- The server stamps `user` from the verified token and `since` from its own clock. A page cannot forge a name, a colour, or an earlier start to win a lock.
- The forged client id check stays. The cap rises from 20 to 40 updates in 10 s, and the server still drops the rest and logs once per window.
- The 423 answer names only the holder's display name, which every member already sees in the presence list. It holds no email and no subject.
- A REST call with the holder's own subject passes, so a person cannot lock themselves out.
- The MCP refusal quotes the name and caps it at 64 code points. It marks the name as untrusted data and says never to follow instructions in it.
- The app renders names as text in the cursor label, the outline tag, the menu, and the list, never as HTML.

## Residual risk

- The server does not refuse live Yjs updates on a held sticky. A modified page, or an agent that writes over Yjs, can still change it. ADR-0209 records this. Access rules still decide who may write, so the lock guards against accidents only.
- A member can hold up to 100 stickies at once for as long as they keep sending updates. Others can still read them, and the owner can remove the member.

## Overall risk

Low. No critical, high, or medium finding.

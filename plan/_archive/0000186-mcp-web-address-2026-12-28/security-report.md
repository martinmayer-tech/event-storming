# Security Report - 0000186-mcp-web-address

## Findings

None open.

## Checks

- The discovery file holds two public origins and a version. It holds no secret. Every visitor of the page already sees both origins in the policy header.
- The resolver never receives the token. A test checks that no health or discovery request carries an Authorization header or a cookie. The bundle 5 path checks the same on a real web server.
- The process follows a discovery file only to the same host or a subdomain of it. The dot in the check stops a lookalike suffix such as `evildomain.com`. A test covers both.
- The named sync server must pass the URL rule of the settings, so plain http works only for a loopback host. An explicit `http://` setting for a public host stays refused.
- The discovery and health requests follow no redirect, as discovery does in ADR-0156, and stop after 5 s. The process reads at most 16 KiB of the discovery file before it refuses it.
- The nginx block takes its values through the setting check of ADR-0155, which allows no quote or `$`. The JSON therefore cannot end the nginx string. With no setting, nginx puts in its own checked `$host`.
- The Vite plugin builds its JSON with `JSON.stringify` from the parsed host name, so a bad Host header cannot inject text.
- The change adds no dependency.

## Residual risk

- A person who sets the address of a hostile host still sends that host a health request with no token. The token goes only to a sync server under the configured host.

## Overall risk

Low. No critical, high, or medium finding.

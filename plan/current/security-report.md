# Security Report - 0000210-quiet-compose-and-cache-warm-up

## Findings

None open.

## Checks

- `compose.sh` fills only names from a fixed list, and never prints a value. A value in the settings file or the shell wins.
- An empty `PROXIMITY_PUBLIC_URL` or `PROXIMITY_CLIENT_SECRET` keeps voice and chat off, as before.
- The network check reads Docker only, and changes nothing. The operator runs the down.
- The cache job holds no secret, and builds the public image from the pinned public commit.

## Residual risk

- A down stops the app for about a minute during the first update to 0.57.0 or later.

## Overall risk

Low. No critical, high, or medium finding.

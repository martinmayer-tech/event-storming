# Changelog (0000121-coturn-certificate-renewal, 15 DEC 2026)

**Feature:** coturn certificate renewal
**Version:** 0.24.74 (e2e 0.24.7)
**PR:** [#122](https://github.com/martinmayer-tech/event-storming/pull/122). The north-star skill sets the link in its post-merge commit.

## What changed

- The production coturn override adds `coturn-cert-reload`. It hashes `cert.pem` and `key.pem` every 60 s and sends coturn `SIGUSR2` on a change. ADR-0136 records the choice.
- The README renewal step drops the coturn restart.

## Why

coturn kept a renewed certificate unused until a restart, and a restart drops live calls.

## Deviations

- The design gained `README.md` under its component paths.
- The roadmap dropped 0000119, 0000120, and 0000122, because rows 0000035, 0000042, and 0000034 shipped them.

## Validation results

- The full suite with the test database passed 1239 tests. Playwright passed 40.
- A live probe served the new certificate 66 s after the swap, with 0 restarts.

## Skipped phases

None.

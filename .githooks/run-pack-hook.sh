#!/usr/bin/env bash
# Runs the RAVINTIO North Star pack hook of the given name, with the other arguments and standard input (ADR-0225).
# A missing or non-executable pack hook counts as a pass.
set -euo pipefail

hook="$(git rev-parse --show-toplevel)/ravintio-north-star/hooks/$1"
shift
if [ -x "$hook" ]; then exec "$hook" "$@"; fi

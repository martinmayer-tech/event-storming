#!/usr/bin/env bash
# Runs gitleaks for the hooks, with the rules of CI. It takes the arguments of `gitleaks git`.
# If it can't scan, it fails, so that nothing leaves unchecked.
set -euo pipefail

# The same image as the CI job `secrets`. A test compares them.
image=ghcr.io/gitleaks/gitleaks:v8.30.1@sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f

top=$(git rev-parse --show-toplevel)
options=(--config "$top/.github/gitleaks.toml" --redact --no-banner --verbose)

if command -v gitleaks >/dev/null 2>&1; then
  cd "$top"
  exec gitleaks git "$@" "${options[@]}" .
fi

if ! docker info >/dev/null 2>&1; then
  echo "The secret scan needs gitleaks. Install it (macOS: brew install gitleaks), or start Docker." >&2
  exit 1
fi
# A linked worktree keeps its Git data in the main checkout, so the container sees both at their own paths.
gitdir=$(git rev-parse --absolute-git-dir)
common=$(cd "$(git rev-parse --git-common-dir)" && pwd -P)
index=${GIT_INDEX_FILE:-$gitdir/index}
case $index in /*) ;; *) index=$PWD/$index ;; esac
exec docker run --rm --network none --volume "$top:$top:ro" --volume "$common:$common:ro" --workdir "$top" \
  --env GIT_DIR="$gitdir" --env GIT_WORK_TREE="$top" --env GIT_INDEX_FILE="$index" \
  --env GIT_CONFIG_COUNT=1 --env GIT_CONFIG_KEY_0=safe.directory --env 'GIT_CONFIG_VALUE_0=*' \
  "$image" git "$@" "${options[@]}" .

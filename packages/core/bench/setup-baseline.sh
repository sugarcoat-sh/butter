#!/usr/bin/env sh
# Extract library sources from a git ref into ./.baseline for comparison.
# Refs before the monorepo restructure keep them in packages/core-v2/src.
set -eu
ref="${1:-main}"
here="$(cd "$(dirname "$0")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
tmp="$(mktemp -d)"
for src in packages/core/src packages/core-v2/src; do
  if git -C "$root" cat-file -e "$ref:$src/index.ts" 2>/dev/null &&
    git -C "$root" cat-file -e "$ref:$src/scene" 2>/dev/null; then
    git -C "$root" archive "$ref" "$src" | tar -x -C "$tmp"
    rm -rf "$here/.baseline"
    mv "$tmp/$src" "$here/.baseline"
    rm -f "$here/.baseline"/*.test.ts
    rm -rf "$tmp"
    echo "Baseline extracted from $ref:$src into $here/.baseline"
    exit 0
  fi
done
rm -rf "$tmp"
echo "No v2 library sources found at $ref" >&2
exit 1

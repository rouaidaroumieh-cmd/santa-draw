#!/usr/bin/env bash
# Rebuild https://github.com/samuraii78/pip-and-the-silent-night into public/pip-silent-night/
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="${TMPDIR:-/tmp}/pip-and-the-silent-night-sync"
REF="${PIP_GAME_REF:-main}"
REPO="${PIP_GAME_REPO:-https://github.com/samuraii78/pip-and-the-silent-night.git}"

rm -rf "$WORK"
git clone --depth 1 --branch "$REF" "$REPO" "$WORK"
cd "$WORK"
if [[ -f package-lock.json ]]; then npm ci; else npm install; fi
npx vite build --base=/pip-silent-night/
rm -rf "$ROOT/public/pip-silent-night"
cp -a dist "$ROOT/public/pip-silent-night"
echo "Synced to $ROOT/public/pip-silent-night"
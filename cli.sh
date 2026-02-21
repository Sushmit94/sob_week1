#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
mkdir -p out

# Install deps + auto-compile via prepare script (all output to stderr)
if [ ! -d node_modules ]; then
  npm install >&2
fi

# Fallback: build if dist somehow missing after install
if [ ! -f dist/cli/index.js ]; then
  npx tsc >&2
fi

exec node dist/cli/index.js "$@"

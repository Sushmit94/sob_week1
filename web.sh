#!/usr/bin/env bash
# Chain Lens Web server launcher
# Starts the API server and prints the URL.

set -e

cd "$(dirname "$0")"

# Run server via ts-node
exec npx ts-node src/api/server.ts

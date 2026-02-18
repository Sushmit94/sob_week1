#!/usr/bin/env bash
# Chain Lens CLI launcher
# Usage:
#   bash cli.sh <fixture.json>
#   bash cli.sh --block <blk.dat> <rev.dat> <xor.dat>

set -e

# Navigate to script directory
cd "$(dirname "$0")"

# Create out/ if missing
mkdir -p out

# Run CLI via ts-node
npx ts-node src/cli/index.ts "$@"

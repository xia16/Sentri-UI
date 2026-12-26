#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:$PATH"
python3 -I build.py
for check in progress-check scope-check geometry check atlas-check roomfloor preview; do
  node "$check.cjs"
done

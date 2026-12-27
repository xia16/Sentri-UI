#!/bin/bash
# Run from any directory. All pages, data, screenshots and logs stay on this machine.
set -euo pipefail
cd "$(dirname "$0")"
if [ -x /opt/homebrew/bin/node ]; then export PATH="/opt/homebrew/bin:$PATH"; fi
mkdir -p out/log
node --check room.js
python3 -I gen.py out/astra
node walk-tests.cjs | tee out/log/walk.txt
node probe.cjs
node tests.mjs >out/log/logic.txt 2>&1 || { grep '^FAIL' out/log/logic.txt || tail -25 out/log/logic.txt; exit 1; }
tail -1 out/log/logic.txt
node verify-browser.cjs
mkdir -p review
cp out/astra/see.html review/index.html
cp out/astra/screens.png review/screens.png

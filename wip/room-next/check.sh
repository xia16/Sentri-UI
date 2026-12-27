#!/bin/sh
# sh check.sh [name] : build out/<name>.html, then the checks side by side. Prints only what is wrong.
cd "$(dirname "$0")" || exit 1
N=${1:-room}; node build.mjs "$N" || exit 1
node states.mjs & node gates.cjs "out/$N.html" | cut -c1-180 | (head -${MAX:-14}; tail -1) & node taps.cjs "out/$N.html" | grep -v '^ok' & node spec.cjs "out/$N.html" | grep -v '^ok' & node jobs.cjs "out/$N.html" | grep -v '^ok\|taps  out of' & node rules.cjs "out/$N.html" | grep -v '^ok\|^proven' | cut -c1-200 & wait

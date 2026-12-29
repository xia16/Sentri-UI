#!/bin/sh
# Builds the one screen from flow/next, in the order HANDOFF.md gives. Run it from anywhere.
set -e
cd "$(dirname "$0")/.."
node tools/flowui.cjs next
node tools/inline.cjs next
node tools/r9_view_patch.cjs next
# the page's script must parse: a slip in a flow file would leave the whole screen blank
node -e 'const s = require("fs").readFileSync("next/ActLayout3JS.dc.html", "utf8"), i = s.indexOf(">", s.indexOf("data-dc-script")) + 1; new Function("DCLogic", "React", s.slice(i, s.indexOf("</script>", i)).replace(/^\s*(import|export) .*$/gm, ""));'
# the page that is shown is a shorter copy: the canvas leaves a file over 2 MiB blank and says nothing
node tools/lean.cjs next/ActLayout3JS.dc.html ../one/ActLayout3JS.dc.html
node -e 'const s = require("fs").readFileSync("../one/ActLayout3JS.dc.html", "utf8"), i = s.indexOf(">", s.indexOf("data-dc-script")) + 1; new Function("DCLogic", "React", s.slice(i, s.indexOf("</script>", i)).replace(/^\s*(import|export) .*$/gm, ""));'
size=$(wc -c < ../one/ActLayout3JS.dc.html); if [ "$size" -gt 2097152 ]; then echo "ActLayout3JS.dc.html is $size bytes: the canvas shows no file over 2097152"; exit 1; fi
echo "$((2097152 - size)) bytes to spare"
cp next/layout.engine.js next/pigs.module.js ../one/
node tools/inline.cjs next --check

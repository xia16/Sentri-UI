#!/bin/sh
# Builds the one screen from flow/next, in the order HANDOFF.md gives. Run it from anywhere.
set -e
cd "$(dirname "$0")/.."
node tools/flowui.cjs next
node tools/inline.cjs next
node tools/r9_view_patch.cjs next ../one
# the page's script must parse: a slip in a flow file would leave the whole screen blank
node -e 'const s = require("fs").readFileSync("next/ActLayout3JS.dc.html", "utf8"), i = s.indexOf(">", s.indexOf("data-dc-script")) + 1; new Function("DCLogic", "React", s.slice(i, s.indexOf("</script>", i)).replace(/^\s*(import|export) .*$/gm, ""));'
cp next/ActLayout3JS.dc.html next/layout.engine.js ../one/
node tools/inline.cjs next --check

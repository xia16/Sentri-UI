#!/bin/bash
# usage: run.sh <script.cjs> <outTag>
cd "$(dirname "$0")"
export PW="C:/Users/ying_/Documents/Codex/2026-09-08/clo/Sentri-UI/node_modules/playwright"
export OUT="C:/Users/ying_/AppData/Local/Temp/claude/c51da18d9c33a6df/a2634404-9812-4240-a113-9d857e62a1b6/scratchpad/pens/review/flowC/$2"
mkdir -p "$OUT"
S="$1"; shift 2; timeout 175 node "$S" "$@" 2>&1 | sed -e 's#C:\\Users\\ying_\\AppData\\Local\\Temp\\claude\\c51da18d9c33a6df\\a2634404-9812-4240-a113-9d857e62a1b6\\scratchpad\\pens\\review\\flowC\\##'

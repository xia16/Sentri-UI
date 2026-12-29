#!/bin/bash
# usage: PW=<folder of playwright> run.sh <script.cjs> <outTag>: runs one browser script; its pictures go to ${OUT_ROOT:-/tmp/edit-layout}/<outTag>
cd "$(dirname "$0")"
export PW="${PW:-playwright}" OUT="${OUT_ROOT:-/tmp/edit-layout}/$2"
mkdir -p "$OUT"
S="$1"; shift 2; node "$S" "$@" 2>&1

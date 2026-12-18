#!/bin/bash
# designs/ring/render.sh <year> <theme> [scale] [x y w h]   ->  out/<year>/<theme>.png, or <theme>-crop.png for one part, in drawing units
# Needs Google Chrome (set CHROME if it is somewhere unusual) and a connection for the typeface.
set -e
[[ "$1" =~ ^[0-9]{4}$ ]] || { echo "Give the year first, for example: designs/ring/render.sh 2026 night"; exit 1; }
root="$(cd "$(dirname "$0")/../.." && pwd)"; dir="${OUT:-$root/out}/$1"; t=${2:-night}; s=${3:-0.5}; x=${4:-0}; y=${5:-0}; w=${6:-2400}; h=${7:-3200}; o="$dir/$t${4:+-crop}.png"
for c in "$CHROME" "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" /usr/bin/google-chrome /usr/bin/google-chrome-stable /usr/bin/chromium /usr/bin/chromium-browser; do [ -n "$c" ] && [ -x "$c" ] && { chrome="$c"; break; }; done
[ -n "$chrome" ] || { echo "Google Chrome was not found. Set CHROME to where it is."; exit 1; }
W=$(python3 -c "print(round($w*$s))"); H=$(python3 -c "print(round($h*$s))"); f=$(mktemp -d)
{ echo '<!doctype html><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Shantell+Sans:wght@300..800&display=block" rel="stylesheet"><style>html,body{margin:0}svg{display:block}</style>'; sed "s|viewBox=\"0 0 2400 3200\"|viewBox=\"$x $y $w $h\" width=\"$W\" height=\"$H\"|" "$dir/$t.svg"; } > "$f/i.html"
"$chrome" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$f/p" --virtual-time-budget=9000 --window-size=$W,$H --screenshot="$o" "file://$f/i.html" 2>&1 | grep -E 'bytes written|CONSOLE'

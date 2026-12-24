#!/bin/bash
# sheet.sh name ids [size] : render up to 4 moments and lay them out two by two
cd "$(dirname "$0")/.."; rm -f shots/$1_*; timeout 80 uv run -q --no-project --with playwright python -I build/shot.py "$2" "$1" ${3:-1440x810} 2>&1 | cut -c1-500 | tail -4
I=(); IFS=,; for i in $2; do I+=(-i "shots/$1_$(echo $i | tr -d '@/').jpg"); done; unset IFS
ffmpeg -v error -y "${I[@]}" -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack,scale=2000:-1" shots/$1.jpg

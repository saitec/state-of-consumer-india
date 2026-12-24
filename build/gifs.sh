#!/bin/bash
# Turns the recorded frames in shots/rec into the README GIFs.
cd "$(dirname "$0")/../shots/rec"
G() { ffmpeg -v error -y "${@:4}" -filter_complex "${2},split[a][b];[a]palettegen=max_colors=${3}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" ../../media/${1}.gif; }
G opening "fps=11,scale=680:-1:flags=lanczos" 128 -t 8.4 -f concat -i opening/list.txt &
G flight "fps=12,scale=680:-1:flags=lanczos" 144 -t 6.4 -framerate 24 -i fly/%04d.jpg &
G weather "fps=8,scale=680:-1:flags=lanczos" 160 -framerate 14 -i weather/%04d.jpg &
G day "crop=1200:396:0:0,fps=10,scale=680:-1:flags=lanczos" 160 -framerate 18 -i day/%04d.jpg & wait

#!/usr/bin/env bash
# Run from templates/arancia to rebuild the second shot and its alternate player.
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
convert rossa.webp -depth 8 "rgba:$tmp/rossa.rgba"
g++ -std=c++17 -fopenmp -march=native -ffast-math -O3 source/pool.cpp -o "$tmp/render"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
"$tmp/render" 1152 255 60 0 "$tmp" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1152x1152 -r 60 -i - \
 -vf 'scale=960:960:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -an -vcodec libx264 -threads 4 -preset medium -crf 20 \
 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart pool.mp4
still(){
 "$tmp/render" "$1" 1 60 "$2" "$tmp" | ffmpeg -loglevel error -y -f rawvideo -s "${1}x${1}" -pix_fmt rgb24 -i - -frames:v 1 -c:v libwebp -quality 95 "$3.webp"
}
still 640 -1 surface
still 1408 4.233 ice
ffmpeg -loglevel error -y -i pool.mp4 -vf 'select=not(mod(n\,2)),scale=512:512:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 81 -start_number 0 frames/pool-%d.webp

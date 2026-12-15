#!/usr/bin/env bash
# Run from templates/arancia. Requires g++ with OpenMP, ImageMagick and ffmpeg.
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for name in fruit rossa splash; do
  convert "$name.webp" -depth 8 "rgba:$tmp/$name.rgba"
done
g++ -fopenmp -std=c++17 -ffast-math -O3 -march=native source/scene.cpp -o "$tmp/render"
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-6}
"$tmp/render" 1152 375 60 0 "$tmp" | ffmpeg -loglevel error -y -f rawvideo -pixel_format rgb24 -s 1152x1152 -r 60 -i pipe:0 \
  -vf 'scale=960:960:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -an -vcodec libx264 -threads 4 -preset medium -crf 20 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$tmp/master.mp4"
ffmpeg -v error -y -i "$tmp/master.mp4" -vcodec libx264 -threads 7 -preset medium -crf 23 -movflags +faststart transform.mp4
ffmpeg -v error -y -i transform.mp4 -vf scale=960:960:in_color_matrix=bt709:out_color_matrix=bt601 -frames:v 1 -c:v libwebp -quality 93 still-0.webp
# Render the end still at the label artwork's native resolution for zoom.
"$tmp/render" 1664 1 60 6.233333 "$tmp" | ffmpeg -v error -y -f rawvideo -pixel_format rgb24 -s 1664x1664 -i pipe:0 \
  -frames:v 1 -c:v libwebp -quality 95 still-374.webp
bash source/frames.sh

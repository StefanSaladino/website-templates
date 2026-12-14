#!/usr/bin/env bash
# Run from previews/arancia. Requires g++ with OpenMP, ImageMagick and ffmpeg.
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
for frame in 0 374; do
  ffmpeg -v error -y -i transform.mp4 -vf "select=eq(n\\,$frame)" -frames:v 1 -c:v libwebp -quality 93 "still-$frame.webp"
done

#!/usr/bin/env bash
# Rebuild only the A05 serving shot from a licensed, inspected live-action plate.
# Run in templates/arancia: bash source/photo-serve.sh /path/to/footage.mp4
set -euo pipefail
input=$(realpath "${1:?pass a local source clip}")
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
duration=$(ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$input")
# Keep the original brand/can establishing beat; use real liquid thereafter.
# Normalize the source to seven-plus seconds without interpolating fake droplets.
speed=$(python3 -c 'import sys; print(7.30/float(sys.argv[1]))' "$duration")
ffmpeg -v error -y -i "$input" -filter_complex_threads 2 -filter_complex "
[0:v]setpts=${speed}*PTS,fps=48,split=2[bg][fg];
[bg]scale=960:960:force_original_aspect_ratio=increase,crop=960:960,gblur=sigma=45,eq=brightness=-0.25:saturation=0.8[base];
[fg]scale=960:960:force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1[front];
[base][front]overlay=(W-w)/2:(H-h)/2,format=yuv420p,setsar=1[out]" -map '[out]' -an -t 7.30 -c:v libx264 -preset fast -crf 17 "$tmp/plate.mp4"
ffmpeg -v error -y -i serve.mp4 -i "$tmp/plate.mp4" -filter_complex_threads 2 -filter_complex "
[0:v]trim=duration=0.95,setpts=PTS-STARTPTS,fps=48,scale=960:960,setsar=1,format=yuv420p,settb=AVTB[a];
[1:v]setpts=PTS-STARTPTS,fps=48,setsar=1,format=yuv420p,settb=AVTB[b];
[a][b]xfade=transition=fade:duration=0.35:offset=0.60,tpad=stop_mode=clone:stop_duration=0.75,trim=duration=8.5,fps=48,format=yuv420p[v]" -map '[v]' -an -c:v libx264 -preset medium -crf 20 -movflags +faststart "$tmp/serve.mp4"
# Last still is from the very same filmed plate, not a separately invented glass.
ffmpeg -v error -y -ss 8.25 -i "$tmp/serve.mp4" -frames:v 1 -vf scale=1408:1408:flags=lanczos -c:v libwebp -quality 92 "$tmp/glass.webp"
mkdir "$tmp/frames"
ffmpeg -v error -y -i "$tmp/serve.mp4" -vf 'select=not(mod(n\,2)),scale=512:512:flags=lanczos,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 81 -start_number 0 "$tmp/frames/serve-%d.webp"
test -s "$tmp/frames/serve-12.webp"
test -s "$tmp/glass.webp"
mv "$tmp/serve.mp4" serve.mp4
mv "$tmp/glass.webp" glass.webp
rm -f frames/serve-*.webp
mv "$tmp"/frames/serve-*.webp frames/

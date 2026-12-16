#!/usr/bin/env bash
# Run from the repository root with bash previews/arancia/pour/source/build-s04c.sh.
# Set CHECK_ONLY=1 to compile, hash-check and re-render the registered last pose.
set -euo pipefail
p=previews/arancia/pour
d=$p/source
a=templates/arancia
t=${1:-$(mktemp -d)}
mkdir -p "$t" "$t/master" "$t/generated" "$p/s04"
s=$t/generated
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-5}
echo "Offline render workspace $t"
# Build from the frozen optical proof in a scratch tree. Preserve S02B and S03.
cp "$d"/{prepare-s03-render.py,prepare-s04a-render.py,prepare-s04b-render.py,s02-blocking.cpp,integrated-pour.cpp} "$s"
python3 "$s/prepare-s04a-render.py" "$s"
python3 "$s/prepare-s04b-render.py" "$s"
patch -o "$s/s04c-render.generated.cpp" "$s/s04b-render.generated.cpp" < <(sed '/^--- a\/s04b-optics/,$d' "$d/s04c.patch")
patch -o "$s/s04c-optics.generated.cpp" "$s/s04b-optics.generated.cpp" < <(sed -n '/^--- a\/s04b-optics/,$p' "$d/s04c.patch")
gzip -dc "$d/s04-assets/physics.bin.gz" > "$t/physics.bin"
echo "f33f23365e4daf603436d16ef664815d15b2b48ab1cb03553c509c1af03ad907  $t/physics.bin" | sha256sum -c -
python3 "$d/prepare-ice.py" "$a/source/calibrate-glass.py" "$t/dry-ice.hpp"
for n in rossa splash; do convert "$a/$n.webp" -depth 8 "rgba:$t/$n.rgba"; done
for n in ice-detail stream-uv metal-detail; do convert "$d/s04-assets/$n.png" -depth 8 "rgba:$t/$n.rgba"; done
g++ -std=c++17 -O3 -fopenmp -I "$d" -I "$t" "$s/s04c-render.generated.cpp" -o "$t/render"
"$t/render" --geometry "$t/physics.bin" > "$t/camera.ndjson"
test "$(wc -l < "$t/camera.ndjson")" = 517
"$t/render" 1792 1 60 8.6 "$t" 1 "$t/physics.bin" | convert -size 1792x1792 -depth 8 rgb:- -quality 95 "$t/s04-glass.webp"
if [ "${CHECK_ONLY:-0}" = 1 ]; then
  compare -metric RMSE "$t/s04-glass.webp" "$p/s04-glass.webp" null: || { echo 'Rest image differs. Check compiler and encoder versions.'; exit 1; }
  exit 0
fi
"$t/render" 1152 517 60 0 "$t" 1 "$t/physics.bin" | ffmpeg -hide_banner -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1152x1152 -r 60 -i - -compression_level 1 -threads 3 -start_number 0 "$t/master/%04d.png"
cp "$t/s04-glass.webp" "$p/s04-glass.webp"
cp "$t/camera.ndjson" "$d/s04-assets/camera.ndjson"
mkdir -p "$t/left"
"$t/render" --left "$t" "$t/left"
# Preserve original 960 px vertical resolution. Include a second viewing
# area for the left end of the tilted can, with a single shared decoder.
python3 "$d/extend-s04.py" "$t" | ffmpeg -y -v error -f rawvideo -pix_fmt rgb24 -s 2074x1152 -r 60 -i - \
 -vf "scale=1728:960:flags=lanczos:out_color_matrix=bt709,setsar=1,format=yuv420p" -c:v libx264 -preset fast -crf 16 -g 60 -threads 5 -movflags +faststart -color_primaries bt709 -colorspace bt709 -color_trc bt709 -an "$p/s04/serve.mp4" \
 -vf "select='not(mod(n,2))',setpts=N/30/TB,scale=1008:560:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop=13,tile=4x4" -fps_mode passthrough -c:v libwebp -quality 84 -start_number 0 "$p/s04/frames-%d.webp"

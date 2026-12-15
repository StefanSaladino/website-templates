#!/usr/bin/env bash
# Build D1 outside the gallery. Pass a dedicated scratch output directory.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
ref="$root/templates/arancia"
out="$(realpath -m "${1:?output directory required}")"
case "$out/" in "$ref/"*) echo 'Refusing gallery output' >&2; exit 2;; esac
mkdir -p "$out/frames" "$out/review"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
python3 "$here/prepare-ice.py" "$ref/source/calibrate-glass.py" "$tmp/dry-ice.hpp"
convert "$ref/rossa.webp" -depth 8 "rgba:$tmp/rossa.rgba"
g++ -std=c++17 -fopenmp -O3 -ffast-math -I "$tmp" "$here/dry-lift.cpp" -o "$tmp/dry"
g++ -std=c++17 -fopenmp -O3 -ffast-math "$ref/source/pool.cpp" -o "$tmp/pool"
"$tmp/dry" 960 85 48 0 "$tmp" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 960x960 -r 48 -i - \
  -vf 'scale=960:960:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -an -c:v libx264 -threads 4 -preset medium -crf 19 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$out/dry-lift.mp4"
ffmpeg -v error -y -i "$out/dry-lift.mp4" -vf 'select=not(mod(n\,2)),scale=512:512:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 83 -start_number 0 "$out/frames/dry-lift-%d.webp"
still() {
  "$tmp/$1" 960 1 "$2" "$3" "$tmp" | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 960x960 -i - -frames:v 1 -update 1 "$out/review/$4.png"
}
still pool 60 4.233333 pool-end
still dry 48 0 lift-start
still dry 48 .666667 airborne
still dry 48 1.0 glass-entry
still dry 48 1.75 dry-end
ffmpeg -v error -y -i "$out/dry-lift.mp4" -vf 'select=eq(n\,84)' -frames:v 1 -c:v libwebp -quality 95 "$out/dry-last.webp"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,nb_frames,duration -of json "$out/dry-lift.mp4" > "$out/review/media.json"
python3 - "$out" <<'PY'
import json,sys
from pathlib import Path
from PIL import Image
import numpy as np
p=Path(sys.argv[1])
stream=json.loads((p/'review/media.json').read_text())['streams'][0]
assert (stream['width'],stream['height'],stream['avg_frame_rate'],int(stream['nb_frames']))==(960,960,'48/1',85),stream
for i in range(3):
    with Image.open(p/f'frames/dry-lift-{i}.webp') as im: assert im.size==(2048,2048)
a=np.asarray(Image.open(p/'review/pool-end.png').convert('RGB'),dtype=np.float32)
b=np.asarray(Image.open(p/'review/lift-start.png').convert('RGB'),dtype=np.float32)
err=np.abs(a-b)
last=np.asarray(Image.open(p/'review/dry-end.png').convert('RGB'),dtype=np.float32)
metrics={'source_frames':85,'fallback_samples':43,'max_timestamp_seconds':84/48,'handoff_mean_absolute_rgb_error':float(err.mean()),'handoff_pixels_with_any_channel_error_over_20':float((err.max(axis=2)>20).mean()),'first_to_last_mean_absolute_rgb_change':float(np.abs(a-last).mean()),'visual_approval':False}
(p/'review/metrics.json').write_text(json.dumps(metrics,indent=2)+'\n')
print(metrics)
assert err.mean()<8 and (err.max(axis=2)>20).mean()<.1, 'Opening plate differs substantially; do not publish.'
assert np.abs(a-last).mean()>5, 'The can/glass did not move.'
# Annotated diagnostics are not used as website imagery.
diff=np.uint8(np.clip(err*4,0,255))
Image.fromarray(diff).save(p/'review/handoff-difference.png')
PY

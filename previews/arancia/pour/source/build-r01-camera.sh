#!/usr/bin/env bash
# R01 is a 512-square 24 fps blocking study; final materials/render later.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
ref="$root/templates/arancia"
cache="$(realpath "${1:?physics artifact directory}")"
out="$(realpath -m "${2:?scratch output directory}")"
case "$out/" in "$root/"*) echo 'Use scratch output outside repo' >&2; exit 2;; esac
mkdir -p "$out/frames" "$out/review"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
python3 "$here/pack-pour-cache.py" "$cache/dynamics" "$tmp/cache.bin"
python3 "$here/prepare-ice.py" "$ref/source/calibrate-glass.py" "$tmp/dry-ice.hpp"
convert "$ref/rossa.webp" -depth 8 "rgba:$tmp/rossa.rgba"
g++ -std=c++17 -fopenmp -O3 -ffast-math -I "$tmp" "$here/r01-camera.cpp" -o "$tmp/camera"
g++ -std=c++17 -fopenmp -O3 -ffast-math -I "$tmp" "$here/dry-lift.cpp" -o "$tmp/dry"
"$tmp/camera" 512 "$tmp/cache.bin" "$tmp" geometry > "$out/review/camera.ndjson"
"$tmp/camera" 512 "$tmp/cache.bin" "$tmp" frames | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 512x512 -r 24 -i - -vf 'scale=out_color_matrix=bt709,format=yuv420p' -an -c:v libx264 -crf 19 -threads 4 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$out/r01-serving.mp4"
ffmpeg -v error -y -i "$out/r01-serving.mp4" -vf 'scale=512:512:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 83 -start_number 0 "$out/frames/r01-serving-%d.webp"
ffmpeg -v error -y -i "$out/r01-serving.mp4" -vf 'select=eq(n\,222)' -frames:v 1 -c:v libwebp -quality 95 "$out/r01-last.webp"
"$tmp/dry" 512 1 48 0 "$tmp" > "$tmp/first.rgb"
ffmpeg -v error -i "$out/r01-serving.mp4" -frames:v 1 -f rawvideo -pix_fmt rgb24 "$tmp/decoded.rgb"
for f in 0 11 26 42 54 108 164 199 222; do
  ffmpeg -v error -y -i "$out/r01-serving.mp4" -vf "select=eq(n\,$f)" -frames:v 1 -update 1 "$out/review/frame-$f.png"
done
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,nb_frames,duration -of json "$out/r01-serving.mp4" > "$out/review/media.json"
python3 - "$tmp" "$out" <<'PY'
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
tmp,out=map(Path,sys.argv[1:])
m=json.loads((out/'review/media.json').read_text())['streams'][0]
assert (m['width'],m['height'],m['avg_frame_rate'],int(m['nb_frames']))==(512,512,'24/1',223)
assert len(list((out/'frames').glob('r01-serving-*.webp')))==14
for f in (out/'frames').glob('*.webp'):
    with Image.open(f) as im: assert im.size==(2048,2048)
g=[json.loads(x) for x in (out/'review/camera.ndjson').read_text().splitlines()]
assert len(g)==223 and g[0]['camera']==[0,0,1]
assert all(abs(q['nozzle_world'][0]-g[42]['nozzle_world'][0])<1e-5 and abs(q['nozzle_world'][1]-g[42]['nozzle_world'][1])<1e-5 for q in g[42:166])
last=g[-1]
assert abs(last['glass_foot_uv'][0]-.5)<1e-5
assert all(0<x<1 for x in last['glass_bounds'])
error=np.abs(np.fromfile(tmp/'first.rgb',np.uint8).astype(float)-np.fromfile(tmp/'decoded.rgb',np.uint8).astype(float))
print('Encoded opening mean RGB error:',float(error.mean()),flush=True)
assert error.mean()<5,'Encoded opening mismatch'
clip=[q['frame'] for q in g[0:166] if min(q['can_bounds'][:2])<0 or max(q['can_bounds'][2:])>1]
# Bounds are conservative; flag rather than silently accept for visual review.
report={'opening_encoded_mean_rgb_error':float(error.mean()),'last_glass_bounds':last['glass_bounds'],'last_foot_uv':last['glass_foot_uv'],'final_camera':last['camera'],'pre_cutoff_can_bound_warnings':clip,'visual_approval':False}
(out/'review/registration.json').write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps(report),flush=True)
frames=[0,11,26,42,54,108,164,199,222]
board=Image.new('RGB',(3*280,3*302),(35,8,12));d=ImageDraw.Draw(board)
for i,f in enumerate(frames):
    im=Image.open(out/f'review/frame-{f}.png').resize((280,280),Image.Resampling.LANCZOS)
    x=i%3*280;y=i//3*302;board.paste(im,(x,y));d.text((x+8,y+283),f'{f/24:.3f}s',fill='white')
board.save(out/'review/contact-sheet.jpg',quality=94)
PY

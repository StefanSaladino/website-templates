#!/usr/bin/env bash
# Offline integrated render; inputs are the passed D2b cache and original can.
set -euo pipefail
here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/../../../.." && pwd)"
ref="$root/templates/arancia"
cache="$(realpath "${1:?physics artifact directory required}")"
out="$(realpath -m "${2:?output directory required}")"
case "$out/" in "$root/"*) echo 'Render into scratch storage, not the website tree' >&2; exit 2;; esac
mkdir -p "$out/review" "$out/frames"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export OMP_NUM_THREADS=${OMP_NUM_THREADS:-4}
python3 "$here/pack-pour-cache.py" "$cache/dynamics" "$tmp/cache.bin"
python3 "$here/prepare-ice.py" "$ref/source/calibrate-glass.py" "$tmp/dry-ice.hpp"
convert "$ref/rossa.webp" -depth 8 "rgba:$tmp/rossa.rgba"
g++ -std=c++17 -fopenmp -O3 -ffast-math -I "$tmp" "$here/dry-lift.cpp" -o "$tmp/dry"
g++ -std=c++17 -fopenmp -O3 -ffast-math -I "$tmp" "$here/integrated-pour.cpp" -o "$tmp/pour"
# Exact source-space registration gate before encoding. No crossfade.
"$tmp/dry" 960 1 48 1.75 "$tmp" > "$tmp/dry.rgb"
"$tmp/pour" 960 0 1 "$tmp/cache.bin" "$tmp" 48 > "$tmp/start.rgb"
python3 - "$tmp" "$out" <<'PY'
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image
p=Path(sys.argv[1]);out=Path(sys.argv[2])
a=np.fromfile(p/'dry.rgb',np.uint8).reshape(960,960,3)
b=np.fromfile(p/'start.rgb',np.uint8).reshape(960,960,3)
e=np.abs(a.astype(float)-b)
m={'first_frame_mean_absolute_rgb_error':float(e.mean()),'max_channel_error':float(e.max()),'physics_frames':361,'fps':48,'visual_approval':False}
print(m,flush=True)
(out/'review/registration.json').write_text(json.dumps(m,indent=2)+'\n')
Image.fromarray(a).save(out/'review/dry-end.png')
Image.fromarray(b).save(out/'review/pour-start.png')
assert e.mean()<.05 and (e.max(axis=2)>20).mean()<.001,'D1 to D2c handoff failed'
PY
"$tmp/pour" 960 0 361 "$tmp/cache.bin" "$tmp" 48 | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 960x960 -r 48 -i - \
  -vf 'scale=960:960:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -an -c:v libx264 -threads 4 -preset medium -crf 19 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$out/pour-integrated.mp4"
ffmpeg -v error -y -i "$out/pour-integrated.mp4" -vf 'select=not(mod(n\,2)),scale=512:512:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 83 -start_number 0 "$out/frames/pour-integrated-%d.webp"
for f in 3 24 72 144 216 264 312 360; do
  ffmpeg -v error -y -i "$out/pour-integrated.mp4" -vf "select=eq(n\,$f)" -frames:v 1 -update 1 "$out/review/frame-$f.png"
done
ffmpeg -v error -y -i "$out/pour-integrated.mp4" -vf 'select=eq(n\,360)' -frames:v 1 -c:v libwebp -quality 95 "$out/pour-last.webp"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,nb_frames,duration -of json "$out/pour-integrated.mp4" > "$out/review/media.json"
python3 - "$out" <<'PY'
import sys,json
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np
p=Path(sys.argv[1])
m=json.loads((p/'review/media.json').read_text())['streams'][0]
assert (m['width'],m['height'],m['avg_frame_rate'],int(m['nb_frames']))==(960,960,'48/1',361)
sheets=sorted((p/'frames').glob('pour-integrated-*.webp'))
assert len(sheets)==12
for sheet in sheets:
    with Image.open(sheet) as im: assert im.size==(2048,2048)
frames=[3,24,72,144,216,264,312,360]
board=Image.new('RGB',(4*300,2*324),(35,8,12));d=ImageDraw.Draw(board)
for i,f in enumerate(frames):
    im=Image.open(p/f'review/frame-{f}.png').convert('RGB').resize((300,300),Image.Resampling.LANCZOS)
    x=i%4*300;y=i//4*324
    board.paste(im,(x,y));d.text((x+8,y+305),f'{f/48:.3f}s',fill='white')
board.save(p/'review/contact-sheet.jpg',quality=94)
a=np.asarray(Image.open(p/'review/pour-start.png').convert('RGB'),dtype=float)
b=np.asarray(Image.open(p/'review/frame-360.png').convert('RGB'),dtype=float)
assert np.abs(a-b).mean()>5,'No meaningful serving transition'
print('Integrated media validation passed; visual approval remains open.')
PY
# Render the dry lift plus the actual pour in one encoder timeline. The
# common boundary exists once: 85 dry frames + 360 subsequent physics frames.
# No seek, decoder swap, dissolve, or duplicate boundary frame.
{
  "$tmp/dry" 960 85 48 0 "$tmp"
  "$tmp/pour" 960 1 360 "$tmp/cache.bin" "$tmp" 48
} | ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 960x960 -r 48 -i - \
  -vf 'scale=960:960:flags=lanczos:out_color_matrix=bt709,format=yuv420p' -an -c:v libx264 -threads 4 -preset medium -crf 19 \
  -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart "$out/serving-continuous.mp4"
ffmpeg -v error -y -i "$out/serving-continuous.mp4" -vf 'select=not(mod(n\,2)),scale=512:512:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 83 -start_number 0 "$out/frames/serving-continuous-%d.webp"
ffmpeg -v error -y -i "$out/serving-continuous.mp4" -vf 'select=eq(n\,444)' -frames:v 1 -c:v libwebp -quality 95 "$out/serving-last.webp"
ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,nb_frames,duration -of json "$out/serving-continuous.mp4" > "$out/review/serving-media.json"
python3 - "$out" <<'PY'
import sys,json
from pathlib import Path
from PIL import Image
p=Path(sys.argv[1])
m=json.loads((p/'review/serving-media.json').read_text())['streams'][0]
assert (m['width'],m['height'],m['avg_frame_rate'],int(m['nb_frames']))==(960,960,'48/1',445)
assert abs(float(m['duration'])-445/48)<.002
sheets=list((p/'frames').glob('serving-continuous-*.webp'))
assert len(sheets)==14
for f in sheets:
    with Image.open(f) as im: assert im.size==(2048,2048)
print('Combined serving: 445 native frames, 9.270833s, 223 fallback samples.')
PY

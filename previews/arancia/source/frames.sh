#!/usr/bin/env bash
# Only requested on a media decoding error or a sustained playback stall.
# 188 frames of the same shot at 30 fps, in 16-frame sheets.
set -euo pipefail
mkdir -p frames
ffmpeg -loglevel error -y -i transform.mp4 -vf 'select=not(mod(n\,2)),scale=512:512:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601,tile=4x4' -fps_mode passthrough -c:v libwebp -quality 81 -start_number 0 frames/%d.webp

# Run from previews/arancia with @napi-rs/canvas and ffmpeg installed.
set -eo pipefail
node source/render.cjs 1024 | ffmpeg -loglevel error -y -f rawvideo -pixel_format rgba -s 1024x1024 -r 60 -i pipe:0 -an -vcodec libx264 -threads 6 -preset fast -crf 17 -vf 'scale=out_color_matrix=bt709,format=yuv420p' -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart master.mp4
du -h master.mp4
ffmpeg -loglevel error -y -i master.mp4 -vf scale=960:960:flags=lanczos -crf 22 -vcodec libx264 -threads 7 -preset medium -movflags +faststart transform.mp4

set -eu
work=${WORK:?Set WORK to a scratch directory outside the repository}
mkdir -p "$work/mix" "$work/frames"
g++ -O3 -std=c++17 source/physics.cpp -o "$work/physics"
g++ -O3 -ffast-math -march=native source/mix.cpp -o "$work/mixflow"
g++ -O3 -ffast-math -march=native -fopenmp source/phase.cpp -l:libwebp.so.7 -o "$work/render"
for name in bloom frost; do
 if [ ! -f "$work/$name.rgba" ] || [ "source/materials/$name.png" -nt "$work/$name.rgba" ];then
  ffmpeg -loglevel error -y -i "source/materials/$name.png" -pix_fmt rgba -f rawvideo "$work/$name.rgba"
 fi
done
for i in 0 1 2 3 4 5 6; do
 ffmpeg -loglevel error -y -i "sets/$i.webp" -vf scale=512:256 -pix_fmt rgba -f rawvideo "$work/plate$i.rgba"
done
cd "$work"
./physics > motion.log
./mixflow
./render "$@"

#!/bin/bash
# the counter under the drink, with the final look; run after the film
cd /home/user/work/kit
while pgrep -f "film.py ../film" >/dev/null; do sleep 3; done
for f in "$@"; do GROUND=1 python3 drink.py /home/user/work/st/n$f.exr $f .3 1800 2>&1 | grep -E "Error|rendered"; done
echo ALLDONE

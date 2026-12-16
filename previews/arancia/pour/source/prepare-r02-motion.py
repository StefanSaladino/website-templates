"""Assemble the R02 candidate B motion study from versioned R01 sources.
Run only in CI scratch checkout. Do not replace R01 or D3 media.
"""
from pathlib import Path
import sys,subprocess
root=Path(sys.argv[1])
s=root/"source"
subprocess.run([sys.executable,str(s/"prepare-r02-native-optics.py"),str(s)],check=True)
# Use the original parallel 223-frame timeline, not the four-frame sample loop.
camera=(s/"r01-camera.cpp").read_text().replace('#include "integrated-pour.cpp"','#include "r02-native-pour.generated.cpp"')
assert '#include "r02-native-pour.generated.cpp"' in camera
assert 'for(int f=0;f<=444;f+=2)' in camera
(s/"r02-native-camera.generated.cpp").write_text(camera)
build=(s/"build-r01-camera.sh").read_text().replace('r01-serving','r02-serving').replace('r01-last','r02-last')
build=build.replace(' -I "$tmp" "$here/r01-camera.cpp"',' -DR02_ICE_BLEND=0.72f -I "$tmp" "$here/r02-native-camera.generated.cpp"')
assert 'DR02_ICE_BLEND=0.72f' in build
(s/"build-r02-motion.generated.sh").write_text(build)
for name in ["r01.html","r01-controller.js"]:
    text=(root/name).read_text().replace("r01","r02").replace("R01 camera study","R02 material motion study").replace("R01 intentionally","R02 intentionally").replace("r02-camera-1","r02-native-72-motion-1")
    (root/name.replace("r01","r02")).write_text(text)
test=(s/"test-r01-camera.mjs").read_text().replace("r01.html","r02.html")
(s/"test-r02-motion.generated.mjs").write_text(test)
print("R02 B motion proof prepared; existing files remain unchanged.")

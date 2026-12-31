"""Check the offline motion history, published film banks and isolated seeks."""
from itertools import product
import json
from math import dist, isfinite
import os
from pathlib import Path
import struct
import subprocess
import tempfile

WORK = Path(os.environ["WORK"]).resolve()
DIST = Path(".")
POSE = struct.Struct("=12f")
COUNT = 414


def check_motion():
    poses = list(POSE.iter_unpack((WORK / "motion.dat").read_bytes()))
    assert len(poses) == COUNT * 3
    for block, release in enumerate((10, 24, 38)):
        track = poses[block::3]
        assert all(pose == track[0] for pose in track[:release + 1])
        assert track[release + 1][1] < track[release][1]
        assert 1.565 < track[60][1] < 3.6
        assert track[-1][1] > track[278][1]
        for frame, pose in enumerate(track):
            assert all(map(isfinite, pose))
            if frame:
                assert dist(pose[:3], track[frame - 1][:3]) < .7, (frame, block)
            axes = pose[3:6], pose[6:9], pose[9:12]
            for i, j in product(range(3), repeat=2):
                dot = sum(x*y for x, y in zip(axes[i], axes[j]))
                assert abs(dot - (i == j)) < 1e-4, (frame, block)
    print("Verified rigid poses, release order and lift through the tonic pour.")


def check_packed():
    offsets = json.loads((DIST / "map.js").read_text().removeprefix("const offsets=").strip().removesuffix(";"))
    assert len(offsets) == 69
    for bank, index in enumerate(offsets):
        data = (DIST / "film" / f"{bank}.bin").read_bytes()
        assert len(index) == 7 and index[0] == 0 and index[-1] == len(data)
        for slot, (start, stop) in enumerate(zip(index, index[1:])):
            frame = 18*(bank//3) + bank%3 + slot*3
            shot = (WORK / "frames" / f"{frame:03}.webp").read_bytes()
            assert shot[:4] == b"RIFF" and shot[8:12] == b"WEBP"
            assert shot == data[start:stop], (bank, frame)
            if frame in (0, COUNT - 1):
                poster = "open.webp" if frame == 0 else "serve.webp"
                assert (DIST / poster).read_bytes() == shot
    print("Verified all 414 packed frames and both posters.")


def check_seeks():
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        (root / "frames").mkdir()
        for item in [WORK / "mix", WORK / "motion.dat", *WORK.glob("*.rgba")]:
            (root / item.name).symlink_to(item)
        for frame in (413, 371, 312, 201, 92, 48):
            subprocess.run([WORK / "render", str(frame), str(frame)], cwd=root, check=True)
            name = Path("frames") / f"{frame:03}.webp"
            assert (root / name).read_bytes() == (WORK / name).read_bytes(), frame
    print("Isolated reverse seeks matched the continuous render.")


if __name__ == "__main__":
    check_motion()
    check_packed()
    check_seeks()

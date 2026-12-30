import sys, argparse, importlib; sys.argv = sys.argv[:]
ap = argparse.ArgumentParser(); ap.add_argument('room', type=int); ap.add_argument('out'); ap.add_argument('--w', type=int, default=800); ap.add_argument('--h', type=int, default=450); ap.add_argument('--spp', type=int, default=48); ap.add_argument('--ev', type=float, default=None); ap.add_argument('--tall', action='store_true'); ap.add_argument('--cam', default=None)
A = ap.parse_args()
from shot import *; import light
m = importlib.import_module(f'room{A.room}'); t = time.time(); m.build(); print('BUILD', round(time.time()-t, 1), flush=True)
z = T.Z[A.room]; light.room(A.room); sea()
if A.cam: v = [float(x) for x in A.cam.split(',')]; camera((v[0], v[1], z+v[2]), (v[3], v[4], z+v[5]), v[6])
elif A.tall: camera((-.4, -9.5, z+1.6), (-.4, T.CUT, z+1.6), 3.9)
else: camera((-.1, -9.5, z+1.25), (-.1, T.CUT, z+1.25), 6.6)
setup(A.w, A.h, A.spp, exposure=light.EV.get(A.room, 0) if A.ev is None else A.ev); render(A.out)

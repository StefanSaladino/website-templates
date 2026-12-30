"""The climb: where the camera is, how open the tower is and how late it is, all as smooth functions of scroll.
q counts screens of scrolling. Also decides where pictures are needed, so nothing jumps between two of them."""
import math, json, sys
import numpy as np
Z = {1: 2.4, 2: 6., 3: 9.6, 4: 13.2, 5: 16.8, 6: 20.4}; CUT = -1.25; OVER = 1.04
LOOK = {'tall': dict(aspect=780/1688, fw=2.115, px=390), 'wide': dict(aspect=16/9, fw=1.25, px=1440)}   # fw: focal length over picture width
def pchip(qs, vs):
    qs, vs = np.array(qs, float), np.array(vs, float); h = np.diff(qs); d = np.diff(vs)/h; m = np.zeros_like(vs)
    for i in range(1, len(vs)-1):
        if d[i-1]*d[i] > 0: a, b = 2*h[i]+h[i-1], h[i]+2*h[i-1]; m[i] = (a+b)/(a/d[i-1]+b/d[i])
    def f(q):
        q = min(max(q, qs[0]), qs[-1]); i = min(len(h)-1, int(np.searchsorted(qs, q, 'right')-1)); t = (q-qs[i])/h[i]; return ((1+2*t)*(1-t)**2*vs[i]+t*(1-t)**2*h[i]*m[i]+t*t*(3-2*t)*vs[i+1]+t*t*(t-1)*h[i]*m[i+1])
    return f
ROOM = {1: (1.95, 2.6), 2: (3.4, 4.15), 3: (4.95, 5.7), 4: (6.5, 7.25), 5: (8.05, 8.8)}; LAMP = (9.95, 10.6); END = 12.4; HOLD = .5
def keys(k):
    tall = k == 'tall'; mid = 1.3 if tall else 1.25; far = -40. if tall else -70.; ex = 0. if tall else -8.; sh = .56 if tall else .155; near = -9.3 if tall else -9.35
    X = {1: -1.1, 2: -.4, 3: -.6, 4: -.75, 5: 0.} if tall else {i: -.05 for i in range(1, 6)}
    q, x, y, z, s = [0., .45], [ex, ex], [far, far+(1.2 if tall else 2.)], [3.4, 3.4], [sh, sh]
    for i, (a, b) in ROOM.items():
        for e, dz in ((a, -.14), (b, .14)): q.append(e); x.append(X[i]); y.append(near); z.append(Z[i]+mid+dz); s.append(0.)
        if i < 5: q.append((b+ROOM[i+1][0])/2); x.append((X[i]+X[i+1])/2); y.append(near-(.9 if tall else 1.5)); z.append((Z[i]+Z[i+1])/2+mid); s.append(0.)
    for e, dz, yy in ((LAMP[0], -.1, 0.), (LAMP[1], .1, .25)): q.append(e); x.append(0. if tall else -.7); y.append((-10.6 if tall else -10.9)+yy); z.append(Z[6]+1.75+dz); s.append(0.)
    if not tall:   # leaving, keep the lamp in sight until the whole tower fits
        for e, xx, d_, zz, ss in ((11.45, -3.2, 25., 19.6, .05), (12., -6.4, 50., 11.2, .125)): q.append(e); x.append(xx); y.append(-d_); z.append(zz); s.append(ss)
    q += [END, END+HOLD]; x += [ex, ex]; y += [far, far]; z += [3.4, 3.4]; s += [sh, sh]; return q, x, y, z, s
def smooth(a, b, q): t = min(1, max(0, (q-a)/(b-a))); return t*t*(3-2*t)
class Climb:
    def __init__(s, k): Q, x, y, z, sh = keys(k); s.k = k; s.L = LOOK[k]; s.f = [pchip(Q, v) for v in (x, None or [math.log(-v) for v in y], z, sh)]
    def cam(s, q): x, ly, z, sh = [f(q) for f in s.f]; return x, -math.exp(ly), z, sh
    def open(s, q): return smooth(.4, 1.6, q)*(1-smooth(LAMP[1]+.35, END-.35, q))
    def steps(s, q): return smooth(.15, .75, q)*(1-smooth(END-.75, END-.1, q))
    def ref(s, q):
        """depth of the plane that the page slides exactly; everything else may drift a little"""
        d = -s.cam(q)[1]; return -3.2+(3.2+.5)*(1-smooth(10.8, 20, d)) if q < 9.2 else -1.7
    def project(s, q, P, c=None):
        x, y, z, sh = c or s.cam(q); f = s.L['fw']*s.L['px']; d = P[1]-y; return f*(P[0]-x)/d, -f*(P[2]-z)/d+sh*s.L['px']
    def jump(s, a, b):
        """largest leftover movement, in phone or desktop pixels, after the page has slid picture a to where b is"""
        ca, cb = s.cam(a), s.cam(b); r = s.ref((a+b)/2); W = s.L['px']; H = W/s.L['aspect']; worst = 0; f = s.L['fw']*W; sa, sb = f/(r-ca[1]), f/(r-cb[1])
        inside = .3 < s.open((a+b)/2) and -ca[1] < 24; ds = (CUT, 3.) if inside else (-4., -1.)
        if (a+b)/2 > 9.2 and -ca[1] < 24: ds = (-3.6, 1.6)
        for u in (-.45, 0, .45):
            for v in (-.45, 0, .45):
                for y in ds:   # a point seen at (u, v) in picture a at depth y
                    d = y-ca[1]; P = (ca[0]+u*W*d/f, y, ca[2]-(v*H-ca[3]*W)*d/f); pa, pb = s.project(a, P, ca), s.project(b, P, cb); Q = ((pa[0])/sa+ca[0], (pa[1]-ca[3]*W)/sa-ca[2]); w = ((Q[0]-cb[0])*sb, (Q[1]+cb[2])*sb+cb[3]*W); worst = max(worst, math.hypot(w[0]-pb[0], w[1]-pb[1]))
        turn = abs(s.open(a)-s.open(b))*math.radians(TURN)*4.1*f/max(5, -ca[1]-4); beam = abs(turn_beam(a)-turn_beam(b))*(W*.5)*.35 if a > 9.2 else 0
        return max(worst/3.2, turn/6., beam/6., abs(sb/sa-1)/.03, abs(a-b)/.1)
TURN = 150.
def turn_beam(q): return .75*smooth(8.6, END+HOLD, q)*1.6
def pictures(k):
    c = Climb(k); out = [0.]; q = 0.
    while q < END+HOLD-1e-6:
        lo, hi = .002, .1
        for _ in range(18): m = (lo+hi)/2; lo, hi = (m, hi) if c.jump(q, q+m) < (1. if k == 'tall' else 2.6) else (lo, m)
        q = min(END+HOLD, q+lo); out.append(q)
    return c, out
if __name__ == '__main__':
    for k in ('tall', 'wide'):
        c, p = pictures(k); print(k, len(p), [sum(a <= x < a+1 for x in p) for a in range(13)])
        if len(sys.argv) > 1: json.dump({'q': [round(x, 5) for x in p], 'cam': [[round(v, 4) for v in c.cam(x)] for x in p], 'ref': [round(c.ref(x), 3) for x in p]}, open(f'{sys.argv[1]}/{k}.json', 'w'))

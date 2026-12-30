"""Which pictures the page really needs. A picture is left out when its neighbours, moved with their distances, already draw it.
python thin.py tall|wide  -> keep-tall.json   (needs film-*/ and depth-*/ of every picture)"""
import sys, json, math, numpy as np, cv2, os; from concurrent.futures import ProcessPoolExecutor
import path as P
K = sys.argv[1]; clear = P.Climb(K); C_, Q = P.pictures(K); W = {'tall': 300, 'wide': 560}[K]; F = P.LOOK[K]['fw']; O = P.OVER; BAR = float(sys.argv[2]) if len(sys.argv) > 2 else .004
cam = [list(clear.cam(q))+[clear.ref(q), clear.open(q)*math.radians(P.TURN), 3.6*clear.steps(q)] for q in Q]; memo = {}
def get(i):
    if i not in memo:
        a = cv2.imread(f'film-{K}/{i:04d}.png'); h = round(W*a.shape[0]/a.shape[1]); a = cv2.resize(a, (W, h), interpolation=cv2.INTER_AREA).astype(np.float32); d = cv2.cvtColor(cv2.imdecode(np.fromfile(f'depth-{K}/{i:04d}.webp', np.uint8), 1), cv2.COLOR_BGR2RGB).astype(np.float32)/255; top = float(open(f'depth-{K}/{i:04d}.txt').read())
        if len(memo) > 40: memo.pop(next(iter(memo)))
        memo[i] = a, cv2.resize(d, (W, h), interpolation=cv2.INTER_LINEAR), top
    return memo[i]
CONE = (4.318, -.045)      # the front wall: radius at the foot, and how it narrows with height
def look(i, n, wall=True):
    """picture i as seen by camera n: colour, how sure, how near (1/distance)"""
    img, far, top = get(i); h, w = img.shape[:2]; c = cam[i]; r = n[4]; X, Y = np.meshgrid((np.arange(w)+.5)/w-.5, (np.arange(h)+.5-h/2)/w); X = (X*O).astype(np.float32); Y = (Y*O).astype(np.float32); k = (r-n[1])/(r-c[1]); t = n[5]-c[5]; ct, st, dz = math.cos(t), math.sin(t), n[6]-c[6]
    S = lambda im, x, y: cv2.remap(im, ((x/O+.5)*w-.5).astype(np.float32), (y/O*w+h/2-.5).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    def land(qx, qy):
        d = S(far, qx, qy); v = d[..., 0]*top; px = c[0]*v+qx/F; py = c[1]*v+1; pz = c[2]*v-(qy-c[3])/F; s = d[..., 1] > .5; px, py = np.where(s, ct*px-st*py, px), np.where(s, st*px+ct*py, py); pz = np.where(d[..., 2] > .5, pz-dz*v, pz); px = px-n[0]*v; py = np.maximum(py-n[1]*v, .01); pz = pz-n[2]*v; return X-px/py*F, Y+pz/py*F-n[3], v/py
    def solve(qx, qy):
        for j in range(5):
            mx, my, near = land(qx, qy)
            if j < 4: g = k*(1 if j < 2 else .7); qx = qx+mx*g; qy = qy+my*g
        return qx, qy, np.hypot(mx, my), near
    fx = (n[0]-c[0])*F/(r-c[1])+X*k; fy = (c[2]-n[2])*F/(r-c[1])+(Y-n[3])*k+c[3]; qx, qy, e, near = solve(fx, fy)
    if wall and (abs(t) > 1e-5 or 0 < n[5]):
        # the front wall is a cone: where this pixel's line of sight meets it, turned back to where it stood in picture i
        dx, dzz = X/F, -(Y-n[3])/F; ra, rb = CONE; za = ra+rb*n[2]; A = dx*dx+1-rb*rb*dzz*dzz; B = n[0]*dx+n[1]-rb*dzz*za; C = n[0]**2+n[1]**2-za*za; D = B*B-A*C; ok = D > 0; s = (-B-np.sqrt(np.maximum(D, 0)))/A; x, y, z = n[0]+s*dx, n[1]+s, n[2]+s*dzz; bx, by = ct*x+st*y, -st*x+ct*y; dep = by-c[1]; gx = F*(bx-c[0])/dep; gy = -F*(z-c[2])/dep+c[3]; ok &= (dep > 1)&(z > 1.5)&(z < 21)
        wx, wy, we, wn = solve(np.where(ok, gx, fx), np.where(ok, gy, fy)); better = ok&(we < .003)&((e > .003)|(wn > near*1.01)); qx, qy, e, near = [np.where(better, p, q) for p, q in ((wx, qx), (wy, qy), (we, e), (wn, near))]
    sure = 1-np.clip((e-.0015)/.0045, 0, 1); sure = sure*((np.abs(qx/O) < .497)&(np.abs(qy/O*w) < h/2-1)); c1 = S(img, qx, qy); c0 = S(img, fx, fy); m = sure[..., None]; return c0*(1-m)+c1*m, sure, near
def blend(a, b, m):
    A, wa, na = look(a, cam[m]); B, wb, nb = look(b, cam[m]); t = (Q[m]-Q[a])/(Q[b]-Q[a]); t = t*t*(3-2*t); both = np.minimum(wa, wb); s = lambda v: np.clip(v, 0, 1)
    ha = 1-.97*both*s((nb/np.maximum(na, 1e-6)-1.03)/.05)*s(t/.1); hb = 1-.97*both*s((na/np.maximum(nb, 1e-6)-1.03)/.05)*s((1-t)/.1)
    wa = (wa+.002)*(1-t+.001)*ha; wb = (wb+.002)*(t+.001)*hb; return (A*wa[..., None]+B*wb[..., None])/(wa+wb)[..., None]
def rock(m):
    """where picture m shows the rock"""
    d = get(m)[1]; h, w = d.shape[:2]; c = cam[m]; v = np.maximum(d[..., 0]*get(m)[2], 1e-4); X, Y = np.meshgrid((np.arange(w)+.5)/w-.5, (np.arange(h)+.5-h/2)/w); return (d[..., 0] > .02)&(c[2]-(Y*O-c[3])/F/v < 1.74)&(np.hypot(c[0]+X*O/F/v, c[1]+1/v) > 4.5)
def wrong(a, b, m): return np.abs(cv2.GaussianBlur(blend(a, b, m)-get(m)[0], (0, 0), 1.)).max(2)
def miss(a, b, m):
    """share of the picture that comes out visibly wrong when m is drawn from a and b"""
    return float(((wrong(a, b, m) > 22)&~rock(m)).mean())
def bar(q): return .006 if 10.7 < q < 11.7 else max(BAR, .028) if 8.8 < q <= 10.7 else BAR       # the beam behind the rail needs close pictures; the lamp's cage never matches exactly
def fine(a, b): return all(miss(a, b, m) < bar(Q[m]) for m in sorted({(a+b)//2, (3*a+b)//4, (a+3*b)//4}-{a, b}))
def run(r):
    a, end = r; out = [a]
    while a < end:
        g = 1
        for n in (2, 3, 4, 5, 6, 8, 10, 12, 14):
            if a+n > end or not fine(a, a+n): break
            g = n
        a += g; out.append(a)
    return out
if __name__ == '__main__':
    n = len(Q); cuts = np.linspace(0, n-1, 13).round().astype(int); cv2.setNumThreads(1)
    with ProcessPoolExecutor(4) as ex: r = list(ex.map(run, zip(cuts, cuts[1:])))
    keep = sorted({int(i) for x in r for i in x}); json.dump(keep, open(f'keep-{K}.json', 'w')); print(K, 'keeps', len(keep), 'of', n); print([sum(a <= Q[i] < a+1 for i in keep) for a in range(13)], 'was', [sum(a <= q < a+1 for q in Q) for a in range(13)])

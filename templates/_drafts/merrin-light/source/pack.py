"""Turn rendered pictures into the page's files. python pack.py SITE [--only json]  expects film-tall/, film-wide/, depth-tall/ and depth-wide/ beside it.
Each file is a WebP picture with a second, small WebP after it: how far away everything is. The last four bytes are that one's length."""
import sys, json, os, glob, io, math; from concurrent.futures import ProcessPoolExecutor
import path as P
SITE = sys.argv[1]; SIZE = {'tall': (780, 58), 'wide': (1440, 64)}
def words():
    R, L = P.ROOM, P.LAMP; f = lambda i: dict(z=P.Z[i], **{'from': 1.52, 'to': 9.5})
    return [dict(id='sea', **{'from': 0, 'to': .72}, fade=.4)]+[dict(id=n, **f(i)) for i, n in enumerate(('hall', 'kitchen', 'bath', 'library', 'bed'), 1)]+[dict(id='lamp', **{'from': L[0]-.45, 'to': L[1]+.35}, fade=.35), dict(id='night', **{'from': P.END-.75, 'to': P.END+P.HOLD}, fade=.6)]
def data():
    out = dict(over=P.OVER, cut=P.CUT, end=P.END+P.HOLD, words=words(), floors=[dict(label=l, at=round(a, 2)) for l, a in [('Sea', 0)]+[(n, sum(P.ROOM[i])/2) for i, n in enumerate(('Hall', 'Kitchen', 'Bath', 'Library', 'Bed'), 1)]+[('The light', sum(P.LAMP)/2)]])
    for k in ('tall', 'wide'):
        c, q = P.pictures(k); r = {n: round(c.cam(sum(P.ROOM[i])/2)[0], 3) for i, n in enumerate(('hall', 'kitchen', 'bath', 'library', 'bed'), 1)}
        out[k] = dict(dir=f'frames/{k}', size=SIZE[k][0], aspect=round(P.LOOK[k]['aspect'], 5), focal=P.LOOK[k]['fw'], near=round(c.cam(sum(P.ROOM[3])/2)[1], 3), lift=c.cam(0)[3], crop=1 if k == 'tall' else 0, keep=18 if k == 'tall' else 14, rooms=r, q=[round(x, 4) for x in q], cam=[[round(v, 5) for v in c.cam(x)]+[round(c.ref(x), 3), round(c.open(x)*math.radians(P.TURN), 5), round(3.6*c.steps(x), 5)] for x in q])
    return out
def one(a):
    from PIL import Image
    s, e, d, q = a; far, top = open(e[:-4]+'.webp', 'rb').read(), float(open(e[:-4]+'.txt').read())
    if not (os.path.exists(d) and os.path.getmtime(d) > max(os.path.getmtime(s), os.path.getmtime(e[:-4]+'.webp'))):
        f = io.BytesIO(); Image.open(s).convert('RGB').save(f, 'WEBP', quality=q, method=6); b = f.getvalue(); assert len(b) > 2000, d
        open(d+'.tmp', 'wb').write(b+far+len(far).to_bytes(4, 'little')); os.replace(d+'.tmp', d)
    n = os.path.getsize(d); assert n > 2000, d; return n, top
if __name__ == '__main__':
    d = data()
    for k in ('tall', 'wide'):
        os.makedirs(f'{SITE}/frames/{k}', exist_ok=True); n = len(d[k]['q']); L = [(f'film-{k}/{i:04d}.png', f'depth-{k}/{i:04d}.exr', f'{SITE}/frames/{k}/{i:04d}.webp', SIZE[k][1]) for i in range(n)]
        if '--part' in sys.argv: L = L[:next((i for i, a in enumerate(L) if not os.path.exists(a[1][:-4]+'.webp')), n)]
        if L:
            with ProcessPoolExecutor() as ex: s = list(ex.map(one, L))
            d[k]['top'] = [round(t, 6) for _, t in s]; print(k, len(s), 'of', n, 'pictures', round(sum(b for b, _ in s)/1e6, 1), 'MB')
    json.dump(d, open(f'{SITE}/climb.json', 'w'), separators=(',', ':'))

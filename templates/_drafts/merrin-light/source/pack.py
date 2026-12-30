"""Turn rendered pictures into the page's files. python pack.py SITE [--only json]  expects film-tall/ and film-wide/ beside it"""
import sys, json, os, glob; from concurrent.futures import ProcessPoolExecutor
import path as P
SITE = sys.argv[1]; SIZE = {'tall': (780, 58), 'wide': (1440, 64)}
def words():
    R, L = P.ROOM, P.LAMP; f = lambda i: dict(z=P.Z[i], **{'from': 1.52, 'to': 9.5})
    return [dict(id='sea', **{'from': 0, 'to': .72}, fade=.4)]+[dict(id=n, **f(i)) for i, n in enumerate(('hall', 'kitchen', 'bath', 'library', 'bed'), 1)]+[dict(id='lamp', **{'from': L[0]-.45, 'to': L[1]+.35}, fade=.35), dict(id='night', **{'from': P.END-.75, 'to': P.END+P.HOLD}, fade=.6)]
def data():
    out = dict(over=P.OVER, cut=P.CUT, end=P.END+P.HOLD, words=words(), floors=[dict(label=l, at=round(a, 2)) for l, a in [('Sea', 0)]+[(n, sum(P.ROOM[i])/2) for i, n in enumerate(('Hall', 'Kitchen', 'Bath', 'Library', 'Bed'), 1)]+[('The light', sum(P.LAMP)/2)]])
    for k in ('tall', 'wide'):
        c, q = P.pictures(k); r = {n: round(c.cam(sum(P.ROOM[i])/2)[0], 3) for i, n in enumerate(('hall', 'kitchen', 'bath', 'library', 'bed'), 1)}
        out[k] = dict(dir=f'frames/{k}', size=SIZE[k][0], aspect=round(P.LOOK[k]['aspect'], 5), focal=P.LOOK[k]['fw'], near=round(c.cam(sum(P.ROOM[3])/2)[1], 3), lift=c.cam(0)[3], crop=1 if k == 'tall' else 0, keep=18 if k == 'tall' else 14, rooms=r, q=[round(x, 4) for x in q], cam=[[round(v, 4) for v in c.cam(x)]+[round(c.ref(x), 3)] for x in q])
    return out
def one(a):
    from PIL import Image
    s, d, q = a
    if os.path.exists(d) and os.path.getmtime(d) > os.path.getmtime(s): return os.path.getsize(d)
    Image.open(s).convert('RGB').save(d, 'WEBP', quality=q, method=6); return os.path.getsize(d)
if __name__ == '__main__':
    d = data(); json.dump(d, open(f'{SITE}/climb.json', 'w'), separators=(',', ':')); print({k: len(d[k]['q']) for k in ('tall', 'wide')})
    if '--only' not in sys.argv:
        for k in ('tall', 'wide'):
            os.makedirs(f'{SITE}/frames/{k}', exist_ok=True); L = [(f, f'{SITE}/frames/{k}/{os.path.basename(f)[:-4]}.webp', SIZE[k][1]) for f in sorted(glob.glob(f'film-{k}/[0-9]*[0-9].png'))]
            with ProcessPoolExecutor() as ex: s = list(ex.map(one, L))
            print(k, len(s), 'pictures', round(sum(s)/1e6, 1), 'MB')

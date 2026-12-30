"""The tower itself: storeys of thick masonry, floors, stair, windows. One storey at a time so rooms can be worked on alone."""
from lib import *
CUT = -1.25; H = 3.6; TH = .6; Z = {1: 2.4, 2: 6., 3: 9.6, 4: 13.2, 5: 16.8, 6: 20.4}; RI = {1: 3.3, 2: 3.2, 3: 3.1, 4: 3.0, 5: 2.9, 6: 2.9}
rout = lambda z: 4.3-.045*z
WIN = {1: [(96, 114)], 2: [(81, 99), (129, 147)], 3: [(93, 111), (141, 159)], 4: [(84, 102), (135, 153)], 5: [(78, 102), (150, 168)]}
SILL, HEAD = .85, 2.4; STAIR = (-18, 62, 17); HOLE = (14, 62)
CHALK = chalk(); LIME = plaster('#efebe2', .85, .1, .012)
FILM = {'on': False}
TOP = {'i': None}   # the highest storey in the scene carries its own ceiling slab
CEIL = {}
def split(o, test, m):
    o.data.materials.append(m); k = len(o.data.materials)-1
    for p in o.data.polygons:
        if test(p): p.material_index = k
def storey(i, wall, floor, ceil, shell='back', beams=None, stair=True, hole_up=True, hole_dn=True, tread=None, sash='#e9e4d8'):
    z0 = Z[i]; R = RI[i]; Ctx.org = Vector((0, 0, 0)); As = sorted(set(range(0, 361, 3))); zs = [z0-TH, z0-.001, z0+SILL, z0+HEAD, z0+H-TH]
    win = lambda a, z: any(p < a < q for p, q in WIN[i]) and z0+SILL < z < z0+HEAD
    w = polar_solid(f'wall{i}', [lambda z: R, rout], As, zs, lambda r, a, z: not win(a, z), LIME); split(w, lambda p: p.center.xy.length < R+.004 and abs(p.normal.z) < .5 and abs(p.normal.xy.normalized().dot(p.center.xy.normalized())) > .9, wall); cut(w, CUT, CHALK)
    def slab(z, up, top, bot, r, hole, nm):
        s = polar_solid(nm, [.001, .6, r-1.02, r+.001], list(range(0, 361, 2)), [z-TH, z], lambda q, a, zz: not (hole and q > r-1.03 and HOLE[0] < a < HOLE[1]), LIME)
        split(s, lambda p: p.normal.z > .5, top); split(s, lambda p: p.normal.z < -.5, bot); return cut(s, CUT, CHALK)
    if FILM['on']:
        def keep(o, test): bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not test(f)], context='FACES'); bm.to_mesh(o.data); bm.free()
        keep(slab(z0, True, floor, ceil, R, hole_dn, f'slab{i}'), lambda f: f.normal.z > -.5); keep(slab(z0+H, True, floor, ceil, R, hole_up, f'slab{i}u'), lambda f: f.normal.z < -.5)
    else: CEIL[i] = ceil; slab(z0, True, floor, CEIL.get(i-1, ceil), R, hole_dn, f'slab{i}')
    if not FILM['on'] and TOP['i'] in (None, i): slab(z0+H, True, floor, ceil, R, hole_up, f'slab{i}u')
    Ctx.org = Vector((0, 0, z0))
    if beams:
        for k, x in enumerate(np.arange(-2.4, 2.5, .8)):
            y1 = math.sqrt(R*R-x*x)+.05
            if x > 1.2: y1 = min(y1, .25)
            b = box('beam', (.16, y1-CUT-.02, .17), beams, (x, (y1+CUT+.02)/2, H-TH-.17), bevel=.012)
    for a, b in WIN[i]: window(i, a, b, sash)
    if stair: flight(i, R, tread or wood('#b98a55', '#7f5730'))
def window(i, a, b, sash):
    """painted sash set two thirds of the way out, oak sill inside"""
    R = RI[i]; ro = rout(Z[i]+1.6); rf = R+(ro-R)*.62; A = math.radians((a+b)/2); w = 2*rf*math.sin(math.radians((b-a)/2))+.02; h = HEAD-SILL; M = paint(sash, .4); rot = (0, 0, A-pi/2)
    c = lambda x, y, z: (rf*math.cos(A)+x*math.sin(A)+y*math.cos(A), rf*math.sin(A)-x*math.cos(A)+y*math.sin(A), SILL+z)
    for x, z, sx, sz in ((-w/2+.035, 0, .07, h), (w/2-.035, 0, .07, h), (0, 0, w, .09), (0, h-.07, w, .07), (0, h*.5-.03, w-.1, .06), (0, 0, .028, h)): box('sash', (sx, .07, sz), M, c(x, 0, z), rot, .006)
    box('pane', (w-.1, .006, h-.1), pane(), c(0, 0, .05), rot, 0)
    ring('sill', R-.05, rf, SILL-.012, SILL+.028, a-.6, b+.6, wood('#b98a55', '#7f5730'), .006, 2)
def flight(i, R, tread):
    a0, a1, n = STAIR; st = (a1-a0)/n; up = H/(n+1); iron = IRON()
    for k in range(n): a = a0+k*st; z = up*(k+1); ring('tread', R-.96, R+.02, z-.055, z, a-1.2, a+st, tread, .008, 1.5)
    # rail follows the inner ends of the treads
    pts = [P(R-.93, a0+st*(k+.5), up*(k+1)+.9) for k in range(-0, n)]; tube('rail', [P(R-.93, a0-1, up+.75)]+pts+[P(R-.93, a1+2, H+.92)], .016, iron)
    for k in range(n): a = a0+st*(k+.5); cyl('bal', .007, .92, iron, P(R-.93, a, up*(k+1)-.01), n=8)
def balustrade(R, lower=True):
    """guard round the hole in the floor where the stair arrives"""
    iron = IRON(); a0, a1 = HOLE; pts = [P(R-1.06, a, .92) for a in np.linspace(a0-1, a1-10, 14)]; tube('guard', pts, .016, iron)
    for a in np.linspace(a0-1, a1-10, 12): cyl('bal', .007, .92, iron, P(R-1.06, a), n=8)
def flight_below(i, tread):
    """the top of the stair coming up from the room underneath, seen through the hole"""
    if FILM['on']: return
    R = RI[i]; Ctx.org = Vector((0, 0, Z[i]-H)); flight(i, R, tread); Ctx.org = Vector((0, 0, Z[i]))

def rail(name, i, r0, r1, z0, z1, m, bevel=.008, a0=-24, a1=204):
    """a moulding round the wall that stops either side of each window"""
    a = a0
    for p, q in sorted(WIN[i])+[(a1, a1)]:
        if p-a > 1: ring(name, r0, r1, z0, z1, a, p, m, bevel, 2)
        a = q

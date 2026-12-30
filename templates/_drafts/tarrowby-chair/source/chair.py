"""A chair builds itself from a flat-lay of its parts. One continuous shot, square frame, transparent ground.
python chair.py --out DIR --frames film --h 1280 --samples 10 [--finish ash|smoked|black]
"film" renders every step from 0 to 239 plus in-between pictures wherever a part moves more than --step pixels on a phone.
Files are named by film position: 0011.png is step 11, 0011.500.png is halfway to step 12."""
import bpy, bmesh, math, os, sys, argparse, time
import numpy as np
from mathutils import Vector, Matrix, Quaternion
ap = argparse.ArgumentParser()
ap.add_argument('--out', default='out'); ap.add_argument('--frames', default='film', help='film, or a list such as 0-239, 0-239:8 or 11,11.5'); ap.add_argument('--step', type=float, default=5); ap.add_argument('--h', type=int, default=1400)
ap.add_argument('--thr', type=float, default=.05); ap.add_argument('--samples', type=int, default=96); ap.add_argument('--shot', default='film', help='film, or weave for the close still'); ap.add_argument('--finish', default='ash'); ap.add_argument('--bg', default='#b9472f'); ap.add_argument('--threads', type=int, default=0)
A = ap.parse_args(); os.makedirs(A.out, exist_ok=True)
pi, tau = math.pi, math.tau; N = 240
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; COL = S.collection
def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]; return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c)
def sm(t): t = min(1, max(0, t)); return t*t*t*(t*(6*t-15)+10)
def span(f, a, b): return min(1, max(0, (f-a)/(b-a)))

# ---------- materials ----------
class G:   # tiny node helper
    def __init__(s, m): s.n = m.node_tree.nodes; s.l = m.node_tree.links; s.b = s.n.get('Principled BSDF')
    def link(s, v, sock):
        if v is None: return
        if hasattr(v, 'is_output'): s.l.new(v, sock)
        else: sock.default_value = v
    def m(s, op, a, b=None, c=None):
        x = s.n.new('ShaderNodeMath'); x.operation = op
        for i, v in enumerate((a, b, c)): s.link(v, x.inputs[i])
        return x.outputs[0]
    def vm(s, op, a, b=None):
        x = s.n.new('ShaderNodeVectorMath'); x.operation = op; s.link(a, x.inputs[0]); s.link(b, x.inputs[1]); return x.outputs[0]
    def noise(s, v, scale, detail=3, rough=.5, dist=0):
        x = s.n.new('ShaderNodeTexNoise'); s.link(v, x.inputs['Vector']); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    def ramp(s, v, stops):
        r = s.n.new('ShaderNodeValToRGB'); s.link(v, r.inputs[0]); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (p, c) in zip(e, stops): q.position = p; q.color = (*c, 1) if len(c) == 3 else c
        return r.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        x = s.n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; s.link(f, x.inputs[0])
        for v, k in ((a, 6), (b, 7)): s.link((*v, 1) if isinstance(v, tuple) and len(v) == 3 else v, x.inputs[k])
        return x.outputs[2]
    def rng(s, v, a, b, c=0, d=1):
        x = s.n.new('ShaderNodeMapRange'); s.link(v, x.inputs[0]); x.interpolation_type = 'SMOOTHSTEP'
        for i, q in enumerate((a, b, c, d)): x.inputs[i+1].default_value = q
        return x.outputs[0]
def newmat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; return m
FIN = {   # early wood, late wood, pore, dry early, dry late, cord
 'ash':    ('#dcb47e', '#b27a41', '#7d4f27', '#e3cdac', '#c9a77c', '#d8bd8e'),
 'smoked': ('#7a5233', '#4c2f1c', '#2a190f', '#7a5233', '#4c2f1c', '#cfb489'),
 'black':  ('#1c1b1b', '#121112', '#0a0a0a', '#1c1b1b', '#121112', '#cdb088')}
OIL = []   # driver sockets for the oil line
def wood(name, cols):
    e, l_, p, de, dl, _ = [srgb(c) if c.startswith('#') else c for c in cols]
    m = newmat(name); g = G(m); tc = g.n.new('ShaderNodeTexCoord'); oi = g.n.new('ShaderNodeObjectInfo'); co = tc.outputs['Object']
    r = oi.outputs['Random']; c = g.n.new('ShaderNodeCombineXYZ')
    g.link(g.m('MULTIPLY_ADD', r, 1.6, .7), c.inputs[0]); g.link(g.m('MULTIPLY_ADD', g.m('FRACT', g.m('MULTIPLY', r, 37.7)), 2.2, -1.1), c.inputs[1]); g.link(g.m('MULTIPLY', r, 91.), c.inputs[2])
    q = g.vm('ADD', co, c.outputs[0])
    # growth rings: distance from the pith, wandering slowly along the grain
    w = g.noise(g.vm('MULTIPLY', q, (.55, .55, .16)), 1., 3)
    wv = g.vm('MULTIPLY', g.vm('SUBTRACT', g.n[g.n[-1].name].outputs[1] if False else w, (.5, .5, .5)), (.55, .55, 0)) if False else None
    sx = g.n.new('ShaderNodeSeparateXYZ'); g.link(q, sx.inputs[0]); X, Y, Z = sx.outputs
    d = g.m('SQRT', g.m('ADD', g.m('POWER', X, 2.), g.m('POWER', Y, 2.)))
    d = g.m('ADD', d, g.m('MULTIPLY', g.m('SUBTRACT', w, .5), .75))
    d = g.m('ADD', d, g.m('MULTIPLY', g.noise(g.vm('MULTIPLY', q, (6, 6, .5)), 1., 2), .02))
    ring = g.m('FRACT', g.m('MULTIPLY', d, 8.5))
    late = g.m('MULTIPLY', g.rng(ring, .25, .93), g.m('SUBTRACT', 1., g.rng(ring, .93, 1.)))
    fib = g.noise(g.vm('MULTIPLY', q, (60, 60, 1.3)), 1., 4, .65)
    fib2 = g.noise(g.vm('MULTIPLY', q, (16, 16, .35)), 1., 3)
    pore = g.m('MULTIPLY', g.rng(g.noise(g.vm('MULTIPLY', q, (75, 75, 3.2)), 1., 1), .60, .70), g.m('SUBTRACT', 1., g.rng(ring, .0, .42)))
    tone = g.m('ADD', g.m('MULTIPLY', late, .72), g.m('MULTIPLY', g.m('SUBTRACT', fib, .5), .55)); tone = g.m('ADD', tone, g.m('MULTIPLY', g.m('SUBTRACT', fib2, .5), .5))
    def col(a, b_, pp, k): return g.mix(g.m('MULTIPLY', pore, k), g.mix(g.rng(tone, -.1, 1.), a, b_), pp)
    oiled = col(e, l_, p, .75); dry = col(de, dl, tuple(x*.75 for x in dl), .5)
    # the oil climbs the chair as a wet edge in world height
    geo = g.n.new('ShaderNodeNewGeometry'); sz = g.n.new('ShaderNodeSeparateXYZ'); g.link(geo.outputs['Position'], sz.inputs[0])
    lvl = g.n.new('ShaderNodeValue'); lvl.outputs[0].default_value = -9; OIL.append(lvl)
    edge = g.m('ADD', g.m('SUBTRACT', lvl.outputs[0], sz.outputs[2]), g.m('MULTIPLY', g.m('SUBTRACT', fib2, .5), .9)); wet = g.rng(edge, -.12, .30)
    hv = g.n.new('ShaderNodeHueSaturation'); hv.inputs['Value'].default_value = 1; g.link(g.m('MULTIPLY_ADD', g.m('FRACT', g.m('MULTIPLY', r, 13.3)), .22, .90), hv.inputs['Value']); g.link(g.mix(wet, dry, oiled), hv.inputs['Color'])
    g.link(hv.outputs[0], g.b.inputs['Base Color'])
    g.link(g.m('ADD', g.m('SUBTRACT', .62, g.m('MULTIPLY', wet, .24)), g.m('MULTIPLY', pore, .2)), g.b.inputs['Roughness'])
    g.link(g.m('MULTIPLY', wet, .22), g.b.inputs['Coat Weight']); g.b.inputs['Coat Roughness'].default_value = .28
    bp = g.n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .35; bp.inputs['Distance'].default_value = .012
    g.link(g.m('SUBTRACT', g.m('MULTIPLY', fib, .4), pore), bp.inputs['Height']); g.link(bp.outputs[0], g.b.inputs['Normal']); return m
cols = FIN[A.finish]; WOOD = wood('wood', cols); WALNUT = wood('wal', FIN['smoked'] if A.finish != 'smoked' else FIN['ash'])
CORD = newmat('cord')
def _c():
    g = G(CORD); uv = g.n.new('ShaderNodeUVMap'); s = g.n.new('ShaderNodeSeparateXYZ'); g.link(uv.outputs[0], s.inputs[0])
    tw = g.m('ABSOLUTE', g.m('SINE', g.m('MULTIPLY', g.m('ADD', g.m('MULTIPLY', s.outputs[0], 1.), g.m('MULTIPLY', s.outputs[1], 7.)), pi*1.)))
    tc = g.n.new('ShaderNodeTexCoord'); n = g.noise(tc.outputs['Object'], 45, 3); n2 = g.noise(tc.outputs['Object'], 3.2, 2)
    c = srgb(cols[5]); dk = tuple(x*.38 for x in c)
    k = g.m('ADD', g.m('MULTIPLY', g.m('POWER', tw, .45), .8), g.m('MULTIPLY', n, .3)); base = g.mix(g.rng(k, .1, .95), dk, c)
    g.link(g.mix(g.m('MULTIPLY', n2, .35), base, tuple(x*.7 for x in c)), g.b.inputs['Base Color']); g.b.inputs['Roughness'].default_value = .72
    bp = g.n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .9; bp.inputs['Distance'].default_value = .012; g.link(g.m('ADD', g.m('POWER', tw, .6), g.m('MULTIPLY', n, .25)), bp.inputs['Height']); g.link(bp.outputs[0], g.b.inputs['Normal'])
_c()
HOLE = newmat('hole'); HOLE.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .018, .01, 1); HOLE.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1

# ---------- geometry: every part is made where it ends up, then given a local frame along its grain ----------
class Part:
    def __init__(s, name, verts, faces, m, centre, axis, uv=None, sharp=40):
        z = Vector(axis).normalized(); x = Vector((0, 0, 1)).cross(z) if abs(z.z) < .9 else Vector((1, 0, 0)); x = (x-z*x.dot(z)).normalized(); y = z.cross(x)
        s.B = Matrix((x, y, z)).transposed(); s.c = Vector(centre); Bi = np.array(s.B)
        v = (np.asarray(verts, float)-np.array(s.c)) @ Bi
        me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], faces); me.update()
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
        me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(sharp)); me.materials.append(m)
        s.o = bpy.data.objects.new(name, me); COL.objects.link(s.o); s.o.rotation_mode = 'QUATERNION'
        s.q1 = s.B.to_quaternion(); s.kids = []; s.off = Vector((0, 0, 0))
    def lie(s, loc, axis, roll=0):
        z = Vector(axis).normalized(); x = Vector((0, 0, 1)); y = z.cross(x); s.q0 = (Matrix.Rotation(roll, 3, z) @ Matrix((x, y, z)).transposed()).to_quaternion(); s.p0 = Vector(loc); return s
    def at(s, t, arc=1.2, off=Vector((0, 0, 0)), rotlead=1.35):
        q = sm(t); u = sm(t*rotlead); p = s.p0.lerp(s.c+off, q)
        p.z += arc*math.sin(pi*min(1, q))*(1-.0*q)
        s.o.location = p; a = s.q0; b = s.q1.copy(); b = -b if a.dot(b) < 0 else b; s.o.rotation_quaternion = a.slerp(b, u)
def sweep(path, rad, n=40, caps=True, oval=1.0):
    P = np.asarray(path, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]
    ref = np.array([1., 0, 0]) if abs(T[0][0]) < .8 else np.array([0, 0, 1.]); V = []; 
    for i, (p, t) in enumerate(zip(P, T)):
        x = ref-t*ref.dot(t); x /= np.linalg.norm(x); y = np.cross(t, x); ref = x; a = np.arange(n)/n*tau
        V.append(p+rad[i]*(np.cos(a)[:, None]*x*oval+np.sin(a)[:, None]*y))
    F = [(i*n+c, i*n+(c+1) % n, (i+1)*n+(c+1) % n, (i+1)*n+c) for i in range(len(P)-1) for c in range(n)]
    if caps: F += [tuple(range(n)), tuple(range((len(P)-1)*n, len(P)*n))]
    return np.concatenate(V), F
def bez(pts, k=60):
    """smooth curve through points (Catmull-Rom, centripetal enough here)"""
    P = [np.array(p, float) for p in pts]; P = [2*P[0]-P[1]]+P+[2*P[-1]-P[-2]]; out = []
    for i in range(1, len(P)-2):
        for t in np.linspace(0, 1, k, endpoint=i == len(P)-3): a, b, c, d = P[i-1:i+3]; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(out)
def rounded_radius(L, r, e0, e1):
    """soften both ends of a turned part. L: arc length samples"""
    tot = L[-1]; r = r.copy()
    for e, x in ((e0, L), (e1, tot-L)):
        if e: k = np.clip(x/e, 0, 1); r *= np.where(x < e, np.sqrt(np.clip(1-(1-k)**2, 0, 1))*.45+.55, 1)
    return r
def arclen(P): return np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
H = 4.25; W = 2.25
def dense_ends(P, r, e):   # add tight samples at the ends for crisp rounding
    L = arclen(P); s = np.unique(np.r_[np.linspace(0, e, 8), np.linspace(e, L[-1]-e, 90), np.linspace(L[-1]-e, L[-1], 8)])
    Q = np.stack([np.interp(s, L, P[:, i]) for i in range(3)], 1); return Q, np.interp(s, L, r), s
def turned(name, pts, rs, e0=.05, e1=.05, m=WOOD, axis=None):
    P = bez(pts); L = arclen(P); u = np.linspace(0, 1, len(rs)); r = np.interp(L/L[-1], u, rs)
    ker = np.hanning(25); ker /= ker.sum(); r = np.convolve(np.pad(r, 12, mode='edge'), ker, 'valid')
    Q, r, s = dense_ends(P, r, max(e0, e1, .02)); r = rounded_radius(s, r, e0, e1); v, f = sweep(Q, r)
    c = Q.mean(0) if len(pts) > 2 else (Q[0]+Q[-1])/2; return Part(name, v, f, m, c, axis or Q[-1]-Q[0])
def spindle(name, a, b, r0, r1, ten=.16, tr=.075):
    """rail with shouldered tenons on both ends"""
    a, b = np.array(a, float), np.array(b, float); d = b-a; L = np.linalg.norm(d); d /= L
    s = [0, .015, ten, ten, ten+.025]; r = [tr-.015, tr, tr, r0-.02, r0]
    for t in np.linspace(.03, .97, 50): s.append(ten+(L-2*ten)*t); r.append(r0+(r1-r0)*math.sin(pi*t)**.8)
    s += [L-ten-.025, L-ten, L-ten, L-.015, L]; r += [r0, r0-.02, tr, tr, tr-.015]
    o = np.argsort(s, kind='stable'); s = np.array(s)[o]; r = np.array(r)[o]
    P = a+np.outer(s, d); n = 40; ref = np.array([0, 0, 1.]); x = np.cross(ref, d); x /= np.linalg.norm(x); y = np.cross(d, x); an = np.arange(n)/n*tau
    v = np.concatenate([p+q*(np.cos(an)[:, None]*x+np.sin(an)[:, None]*y) for p, q in zip(P, r)])
    f = [(i*n+c, i*n+(c+1) % n, (i+1)*n+(c+1) % n, (i+1)*n+c) for i in range(len(P)-1) for c in range(n)]+[tuple(range(n)), tuple(range((len(P)-1)*n, len(P)*n))]
    return Part(name, v, f, WOOD, (a+b)/2, d)

FL, BL = {}, {}
for sx in (-1, 1):
    FL[sx] = turned('front leg', [(sx*2.46, -2.44, 0), (sx*2.36, -2.35, 2.2), (sx*W, -W, 4.66)], [.115, .15, .178, .19, .19, .185], .05, .15)
    BL[sx] = turned('back leg', [(sx*2.40, 2.92, 0), (sx*2.32, 2.46, 2.2), (sx*W, 2.28, 4.25), (sx*2.19, 2.58, 6.0), (sx*2.12, 3.12, 7.75)], [.115, .15, .178, .19, .175, .15, .125], .05, .10)
def legp(sx, sy, z):   # leg centreline at height z
    if sy < 0: P = bez([(sx*2.46, -2.44, 0), (sx*2.36, -2.35, 2.2), (sx*W, -W, 4.66)])
    else: P = bez([(sx*2.40, 2.92, 0), (sx*2.32, 2.46, 2.2), (sx*W, 2.28, 4.25), (sx*2.19, 2.58, 6.0), (sx*2.12, 3.12, 7.75)])
    return np.array([np.interp(z, P[:, 2], P[:, i]) for i in range(3)])
STR = [spindle('st', legp(-1, -1, 2.15), legp(1, -1, 2.15), .095, .135), spindle('st', legp(-1, 1, 2.15), legp(1, 1, 2.15), .095, .135),
       spindle('st', legp(-1, -1, 1.55), legp(-1, 1, 1.55), .095, .135), spindle('st', legp(1, -1, 1.55), legp(1, 1, 1.55), .095, .135)]
RAIL = [spindle('ra', legp(-1, -1, H), legp(1, -1, H), .145, .15), spindle('ra', legp(-1, 1, H), legp(1, 1, H), .145, .15),
        spindle('ra', legp(-1, -1, H), legp(-1, 1, H), .145, .15), spindle('ra', legp(1, -1, H), legp(1, 1, H), .145, .15)]
# mortises: dark sockets on the legs, hidden once the joints close
def socket(part, p, d, legr, ax=None):
    d = Vector(d); ax = part.B.col[2] if ax is None else Vector(ax).normalized(); d = (d-ax*d.dot(ax)).normalized(); x = d.orthogonal().normalized(); y = d.cross(x); c = Vector(p)+d*(legr+.006); n = 24
    vs = [tuple(c+(x*math.cos(i/n*tau)+y*math.sin(i/n*tau))*.078-d*(.0)) for i in range(n)]
    s = Part('socket', vs, [tuple(range(n))], HOLE, c, d); s.o.parent = part.o
    M = (Matrix.Translation(part.c) @ part.B.to_4x4()).inverted() @ Matrix.Translation(s.c) @ s.B.to_4x4(); s.o.rotation_mode = 'XYZ'; s.o.matrix_local = M
for L, sy in ((FL, -1), (BL, 1)):
    for sx in (-1, 1):
        for z, dr in ((2.15, (-sx, 0, 0)), (1.55, (0, -sy, 0)), (H, (-sx, 0, 0)), (H, (0, -sy, 0))):
            r = np.interp(z/4.66*5, range(6), [.115, .15, .178, .19, .19, .185]) if sy < 0 else np.interp(z/7.85*6, range(7), [.115, .15, .178, .19, .175, .15, .125]); socket(L[sx], legp(sx, sy, z), dr, r, legp(sx, sy, z+.1)-legp(sx, sy, z-.1))

# backrest: steam-bent board, front face carries two through tenons with contrasting wedges
TILT = math.radians(15); BZ = 6.95; upv = np.array([0, math.sin(TILT), math.cos(TILT)])
def ybr(x): return 2.50+.62*(1-(x/2.75)**2)
def board():
    ns, nc = 120, 56; hw = 2.80; V = []; ss = np.sin(np.linspace(-pi/2, pi/2, ns))*hw
    for x in ss:
        e = abs(x)/hw; endk = math.sqrt(max(0, 1-max(0, (e-.90)/.10)**2)); h = (1.22-.34*e**2)*(.10+.90*endk)/2; th = .105*(.25+.75*endk)
        dx = np.array([1, -2*.62*x/2.75**2, 0]); dx /= np.linalg.norm(dx); nrm = np.cross(upv, dx); nrm /= np.linalg.norm(nrm)
        c = np.array([x, ybr(x), BZ])+upv*(.10*(1-e*e))
        a = np.arange(nc)/nc*tau; ca, sa = np.cos(a), np.sin(a)
        V.append(c+np.outer(np.sign(ca)*np.abs(ca)**.30*h, upv)+np.outer(np.sign(sa)*np.abs(sa)**.55*th, nrm))
    n = nc; F = [(i*n+c, i*n+(c+1) % n, (i+1)*n+(c+1) % n, (i+1)*n+c) for i in range(ns-1) for c in range(n)]+[tuple(range(n)), tuple(range((ns-1)*n, ns*n))]
    return Part('back', np.concatenate(V), F, WOOD, (0, ybr(0)-.25, BZ), (1, 0, 0), sharp=50)
BACK = board()
PEG = []
for sx in (-1, 1):
    lp = legp(sx, 1, BZ); x = lp[0]; tn = np.array([1, -2*.62*x/2.75**2, 0]); nrm = np.cross(upv, tn); nrm /= np.linalg.norm(nrm); nrm = nrm if nrm[1] < 0 else -nrm; c0 = np.array([x, ybr(x), BZ])+upv*.05+nrm*.112
    P = np.array([c0+nrm*t for t in (-.46, -.02, .012, .022)]); v, f = sweep(P, [.095, .11, .11, .10]); PEG.append(Part('peg', v, f, WALNUT, P.mean(0), nrm))
# ---------- cord ----------
CR = .0315; PITCH = .0615; Z0 = H+.15+CR*.9; IN = W-.20; K = round(IN/PITCH); PITCH = IN/K
def sag(x, y): m = max(abs(x), abs(y))/IN; return -.13*(1-m*m)
def ell(sx, sy, k):
    d = PITCH*(k+.5); a = IN-d; r = .15+CR; pts = []
    ex = legp(sx, sy, H); yr = abs(ex[1]); xr = abs(ex[0])
    for t in np.linspace(-pi*.95, pi/2, 16): pts.append((a, yr+r*math.cos(t), H+r*math.sin(t)))
    for t in np.linspace(0, 1, 16)[1:]: y = yr+(a+.05-yr)*t; pts.append((a, y, Z0+.012+sag(a, min(y, IN))*sm(t*2.2)))
    c = .05
    for t in np.linspace(0, pi/2, 6)[1:-1]: pts.append((a+c-c*math.cos(t), a+c-c*math.sin(t), Z0+.012*(1-t/pi*2)+sag(a, a)))
    for t in np.linspace(0, 1, 16)[:-1]: x = a+c+(xr-a-c)*t; pts.append((x, a, Z0+sag(min(x, IN), a)*sm((1-t)*2.2)))
    for t in np.linspace(pi/2, -pi*.95, 16): pts.append((xr+r*math.cos(t), a, H+r*math.sin(t)))
    P = np.array(pts); P[:, 0] *= sx; P[:, 1] *= sy
    if (sx*sy > 0): P = P[::-1]
    return P
NS = 10; TUBE = []
def tube(P):
    v, _ = sweep(P, np.full(len(P), CR), NS, False); L = arclen(P); return v.reshape(len(P), NS, 3), L
for k in range(K):
    for (sx, sy) in ((-1, -1), (1, -1), (1, 1), (-1, 1)): TUBE.append((k, *tube(ell(sx, sy, k))))
def coil_path(turn0=2.2, turns=13, layers=3):
    P = []
    for l in range(layers):
        t = np.linspace(0, 1, int(turns*56)); t = t if l % 2 == 0 else t[::-1]; r = .30+(.30+turns*.0655-.30)*t; a = (l*turns+np.linspace(0, turns, len(t)))*tau
        P.append(np.c_[r*np.cos(a), r*np.sin(a), np.full(len(t), CR+l*.056)+.006*np.sin(a*3.3)])
    return np.concatenate(P)
CP = coil_path(); CV, CL = tube(CP); COILC = Vector((3.74, -1.6, 0))
def dynmesh(name):
    o = bpy.data.objects.new(name, bpy.data.meshes.new(name)); COL.objects.link(o); return o
CO, CC = dynmesh('weave'), dynmesh('coil')
def fill(o, parts):
    old = o.data; me = bpy.data.meshes.new('d'); V, F, U = [], [], []; b = 0
    for v, L in parts:
        n = len(v)
        if n < 2: continue
        V.append(v.reshape(-1, 3)); i = np.arange(n-1)[:, None]*NS; c = np.arange(NS)[None]; d = (c+1) % NS
        F.append((np.stack([i+c, i+d, i+NS+d, i+NS+c], -1).reshape(-1, 4)+b)); u0 = np.broadcast_to(c/NS, (n-1, NS)); l0 = np.broadcast_to(L[:-1, None], (n-1, NS)); l1 = np.broadcast_to(L[1:, None], (n-1, NS))
        U.append(np.stack([np.stack([u0, l0], -1), np.stack([u0+1/NS, l0], -1), np.stack([u0+1/NS, l1], -1), np.stack([u0, l1], -1)], 2).reshape(-1, 2)); b += n*NS
        F.append(None); F.pop()
    if V:
        V = np.concatenate(V); F = np.concatenate(F); U = np.concatenate(U)
        me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel())
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True)
        uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', U.astype(np.float32).ravel()); me.shade_smooth(); me.materials.append(CORD)
    o.data = me; bpy.data.meshes.remove(old); o.hide_render = b == 0
STATE = {}
def weave(p):
    p = round(p, 5)
    if STATE.get('w') == p: return
    STATE['w'] = p; head = p*(K+2.2); parts = []
    for i, (k, v, L) in enumerate(TUBE):
        g = (head-k-(i % 4)*.12)/2.0
        if g <= 0: continue
        if g >= 1: parts.append((v, L)); continue
        n = max(2, int(np.searchsorted(L, g*L[-1]))); parts.append((v[:n], L[:n]))
    fill(CO, parts); n = int(len(CV)*(1-min(1, p*1.03))); fill(CC, [(CV[:n], CL[:n])] if n > 3 else [])
CC.location = COILC

# ---------- flat-lay ----------
Yv = (0, 1, 0)
BL[-1].lie((-4.25, .10, .19), Yv, 0); BL[1].lie((-3.45, .10, .19), Yv, 0)
FL[-1].lie((-2.55, -1.35, .19), Yv); FL[1].lie((-1.95, -1.35, .19), Yv)
for i, r in enumerate(RAIL): r.lie((-1.25+i*.52, -1.35, .15), Yv, .3*i)
for i, r in enumerate(STR): r.lie((.95+i*.46, -1.35, .135), Yv, .3*i)
BACK.lie((.72, 2.45, .62), (1, 0, 0), 0)
PEG[0].lie((3.48, .45, .11), Yv); PEG[1].lie((3.98, .45, .11), Yv)
def _backlie():   # face up, bow down
    x = Vector((1, 0, 0)); B = BACK.B; up_l = B.transposed() @ Vector(upv); nl = B.transposed() @ Vector((0, -math.cos(TILT), math.sin(TILT)))
    # want local x->world x, board height -> world y, front normal -> up
    src = Matrix((B.transposed() @ Vector((1, 0, 0)), up_l, nl)).transposed(); dst = Matrix(((1, 0, 0), (0, 1, 0), (0, 0, 1))); BACK.q0 = (dst @ src.inverted()).to_quaternion(); BACK.p0 = Vector((.72, 2.55, .42))
_backlie()
def _legs_flat():   # curved legs lie on their side: bend stays in the floor plane
    for sx in (-1, 1):
        p = BL[sx]; B = p.B; ax = (B.transposed() @ Vector((0, 0, 1))).normalized(); sd = B.transposed() @ Vector((1, 0, 0)); ax = Vector((0, 0, 1)); sd = (sd-ax*sd.dot(ax)).normalized(); src = Matrix((ax, sd, ax.cross(sd))).transposed()
        a = Vector((0, 1, 0)); b = Vector((0, 0, 1)); dst = Matrix((a, b, a.cross(b))).transposed(); p.q0 = (dst @ src.inverted()).to_quaternion()
_legs_flat()

# ---------- ground, light ----------
BG = srgb(A.bg)
def plane(name, z):
    me = bpy.data.meshes.new(name); s = 200; me.from_pydata([(-s, -s, z), (s, -s, z), (s, s, z), (-s, s, z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new(name, me); COL.objects.link(o); return o
fm = newmat('floor'); b = fm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*BG, 1); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = 0
fl = plane('catch', 0); fl.data.materials.append(fm); fl.is_shadow_catcher = True
for k in ('visible_glossy', 'visible_transmission', 'visible_diffuse'): setattr(fl, k, False)
f2 = plane('bounce', -.02); f2.data.materials.append(fm); f2.visible_camera = False; f2.visible_shadow = False
def area(loc, target, sx, sy, power, color=(1, 1, 1)):
    L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size = sx; L.size_y = sy; L.energy = power; L.color = color; o = bpy.data.objects.new('a', L); COL.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
area((-10, 5.5, 20), (0, 0, 2), 4.2, 4.2, 13000, (1, .94, .86))
area((13, -10, 10), (0, 0, 3), 10, 10, 1700, (.90, .95, 1))
area((3, 15, 9), (0, 0, 4), 9, 5, 2200, (1, .97, .93))
Wd = bpy.data.worlds.new('w'); S.world = Wd; Wd.use_nodes = True; bg = Wd.node_tree.nodes['Background']; bg.inputs[0].default_value = (*[.5+.5*c for c in BG], 1); bg.inputs[1].default_value = .62

# ---------- camera ----------
cam = bpy.data.cameras.new('c'); C = bpy.data.objects.new('c', cam); COL.objects.link(C); S.camera = C; cam.sensor_width = cam.sensor_height = 24; cam.sensor_fit = 'VERTICAL'; cam.lens = 70
cam.dof.use_dof = True; cam.dof.aperture_fstop = .16
def key(f, ks):
    from bisect import bisect
    x = [k[0] for k in ks]; y = [k[1] for k in ks]
    if f <= x[0]: return y[0]
    if f >= x[-1]: return y[-1]
    n = len(x); d = [(y[i+1]-y[i])/(x[i+1]-x[i]) for i in range(n-1)]; m = [0]*n
    for i in range(1, n-1): m[i] = 0 if d[i-1]*d[i] <= 0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    i = bisect(x, f)-1; h = x[i+1]-x[i]; t = (f-x[i])/h
    return (2*t**3-3*t*t+1)*y[i]+(t**3-2*t*t+t)*h*m[i]+(-2*t**3+3*t*t)*y[i+1]+(t**3-t*t)*h*m[i+1]
def camera(f):
    el = key(f, [(0, 89.9), (8, 88.5), (52, 40), (92, 23), (112, 27), (150, 56), (178, 50), (222, 13), (239, 12)])
    az = key(f, [(0, 0), (8, 0), (52, 22), (92, 36), (112, 27), (150, -12), (178, -24), (222, -36), (239, -37)])   # + looks from the left
    vw = key(f, [(0, 10.1), (8, 10.1), (26, 12.4), (40, 13.2), (60, 12.8), (92, 11.7), (112, 11.5), (150, 11.7), (178, 11.6), (222, 10.7), (239, 10.6)])
    tx = 0; ty = key(f, [(0, -.1), (40, .5), (112, .5), (150, .5), (222, .2), (239, .2)]); tz = key(f, [(0, 0), (8, .1), (26, 1.9), (40, 2.9), (60, 3.3), (92, 3.55), (112, 3.7), (150, 3.6), (178, 3.75), (200, 3.75), (222, 3.6), (239, 3.6)])
    dist = vw*cam.lens/24; e, a = math.radians(el), math.radians(az); fwd = Vector((math.sin(a), math.cos(a), 0)); T = Vector((tx, ty, tz)); pos = T-fwd*dist*math.cos(e)+Vector((0, 0, dist*math.sin(e)))
    z = (pos-T).normalized(); x = Vector((math.cos(a), -math.sin(a), 0)); y = z.cross(x)
    C.matrix_world = Matrix(((x.x, y.x, z.x, pos.x), (x.y, y.y, z.y, pos.y), (x.z, y.z, z.z, pos.z), (0, 0, 0, 1))); cam.dof.focus_distance = dist-.6

def close_up():
    el, az, vw, T, lens = math.radians(30), math.radians(9), 3.7, Vector((-2.75, -1.5, 3.95)), 95
    cam.lens = lens; dist = vw*lens/24; fwd = Vector((math.sin(az), math.cos(az), 0)); pos = T-fwd*dist*math.cos(el)+Vector((0, 0, dist*math.sin(el)))
    z = (pos-T).normalized(); x = Vector((math.cos(az), -math.sin(az), 0)); y = z.cross(x)
    C.matrix_world = Matrix(((x.x, y.x, z.x, pos.x), (x.y, y.y, z.y, pos.y), (x.z, y.z, z.z, pos.z), (0, 0, 0, 1)))
    cam.dof.focus_distance = (pos-Vector((-2.1, -2.2, 4.45))).length; cam.dof.aperture_fstop = .20
    R.resolution_x = int(A.h*1.6)

# ---------- choreography ----------
def pose(f):
    camera(f); gap = .42*(1-sm(span(f, 78, 96)))   # legs stand slightly open, then the frame draws tight
    for L, sy, t0 in ((BL, 1, 10), (FL, -1, 17)):
        for sx in (-1, 1): L[sx].at(span(f, t0+(sx+1)*2, t0+27+(sx+1)*2), 2.2 if sy > 0 else 1.6, Vector((sx*gap, sy*gap, 0)))
    for i, s in enumerate(STR): s.at(span(f, 40+i*4, 64+i*4), 1.4, Vector((0, (-1, 1, 0, 0)[i]*gap, 0))+Vector(((0, 0, -1, 1)[i]*gap, 0, 0)))
    for i, s in enumerate(RAIL): s.at(span(f, 54+i*4, 79+i*4), 1.0, Vector((0, (-1, 1, 0, 0)[i]*gap, 0))+Vector(((0, 0, -1, 1)[i]*gap, 0, 0)))
    t = span(f, 86, 112); n = Vector((0, -math.cos(TILT), math.sin(TILT))); BACK.at(sm(t)*.35+t*.65, 1.2, n*1.3*(1-sm(span(f, 100, 114))))
    for i, p in enumerate(PEG): t = span(f, 100+i*4, 118+i*4); p.at(t, 1.0, n*.75*(1-sm(span(f, 113+i*4, 122+i*4))))
    weave(.5*span(f, 122, 184)+.5*sm(span(f, 122, 184)))
    lv = -9 if f < 188 else -.4+9.2*(lambda x: x*x*(3-2*x))(span(f, 188, 218))
    for o in OIL: o.outputs[0].default_value = lv

# ---------- render ----------
R = S.render; R.engine = 'CYCLES'; cy = S.cycles; cy.device = 'CPU'; R.resolution_x = R.resolution_y = A.h; R.film_transparent = True
cy.samples = A.samples; cy.use_adaptive_sampling = True; cy.adaptive_threshold = A.thr; cy.adaptive_min_samples = 12; cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_prefilter = 'ACCURATE'
cy.max_bounces = 3; cy.glossy_bounces = 2; cy.diffuse_bounces = 2; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4; R.use_persistent_data = True
if A.threads: R.threads_mode = 'FIXED'; R.threads = A.threads
R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.image_settings.compression = 20
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = 0
def film():   # how far does the fastest part travel on a phone screen in each step? Split the step until no jump is larger than --step
    from bpy_extras.object_utils import world_to_camera_view
    global weave; keep, weave = weave, lambda p: None
    parts = [o for o in S.objects if o.type == 'MESH' and o.name not in ('catch', 'bounce') and o not in (CO, CC)]
    at = {o: [o.data.vertices[j].co.copy() for j in np.linspace(0, len(o.data.vertices)-1, 24).astype(int)] for o in parts}
    def look(f): pose(f); bpy.context.view_layer.update(); return np.array([[world_to_camera_view(S, C, o.matrix_world @ p)[:2] for p in at[o]] for o in parts])
    out, was = [], look(0)
    for i in range(N-1):
        worst = 0
        for q in range(1, 5): now = look(i+q/4); worst = max(worst, np.linalg.norm(now-was, axis=-1).max()*4*468); was = now   # 468: the shot's width on a 390 px phone
        n = max(2 if i < 222 else 1, min(8, math.ceil(worst/A.step))); out += [i if k == 0 else round(i+k/n, 3) for k in range(n)]
    weave = keep; return out+[N-1]
def frames(s):
    if s == 'film': return film()
    out = []
    for p in s.split(','):
        if '-' in p: r, *st = p.split(':'); a, b = r.split('-'); out += range(int(a), int(b)+1, int(st[0]) if st else 1)
        else: out.append(float(p) if '.' in p else int(p))
    return out
for f in frames(A.frames):
    fn = os.path.abspath(f'{A.out}/{int(f):04d}{f"{f%1:.3f}"[1:] if f % 1 else ""}.png')
    if os.path.exists(fn): continue
    t0 = time.time(); pose(f); A.shot == 'weave' and close_up(); R.filepath = fn; bpy.ops.render.render(write_still=True); print(f'FRAME {f} {time.time()-t0:.1f}s', flush=True)

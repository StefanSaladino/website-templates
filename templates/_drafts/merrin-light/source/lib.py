"""Helpers for the lighthouse scene: materials, curved masonry, furniture primitives, cloth."""
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler
pi, tau = math.pi, math.tau
def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]; return tuple((x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4) for x in c)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
class Ctx: col = S.collection; org = Vector((0, 0, 0))
def room(name, z):
    c = bpy.data.collections.new(name); S.collection.children.link(c); Ctx.col = c; Ctx.org = Vector((0, 0, z)); return c

# ---------- node helper ----------
class G:
    def __init__(s, m): s.t = m.node_tree; s.n = s.t.nodes; s.l = s.t.links; s.b = s.n.get('Principled BSDF')
    def link(s, v, sock):
        if v is None: return
        if hasattr(v, 'is_output'): s.l.new(v, sock)
        elif isinstance(v, tuple) and len(v) == 3 and sock.type == 'RGBA': sock.default_value = (*v, 1)
        else: sock.default_value = v
    def m(s, op, a, b=None, c=None):
        x = s.n.new('ShaderNodeMath'); x.operation = op
        for i, v in enumerate((a, b, c)): s.link(v, x.inputs[i])
        return x.outputs[0]
    def vm(s, op, a, b=None):
        x = s.n.new('ShaderNodeVectorMath'); x.operation = op; s.link(a, x.inputs[0]); s.link(b, x.inputs[1]); return x.outputs[0]
    def noise(s, v, scale, detail=3, rough=.5, dist=0):
        x = s.n.new('ShaderNodeTexNoise'); s.link(v, x.inputs['Vector']); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; x.inputs['Distortion'].default_value = dist; return x.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        x = s.n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = mode; s.link(f, x.inputs[0])
        for v, k in ((a, 6), (b, 7)): s.link(v, x.inputs[k])
        return x.outputs[2]
    def rng(s, v, a, b, c=0., d=1.):
        x = s.n.new('ShaderNodeMapRange'); s.link(v, x.inputs[0]); x.interpolation_type = 'SMOOTHSTEP'
        for i, q in enumerate((a, b, c, d)): x.inputs[i+1].default_value = q
        return x.outputs[0]
    def xyz(s, v):
        x = s.n.new('ShaderNodeSeparateXYZ'); s.link(v, x.inputs[0]); return x.outputs
    def comb(s, a, b, c):
        x = s.n.new('ShaderNodeCombineXYZ')
        for i, v in enumerate((a, b, c)): s.link(v, x.inputs[i])
        return x.outputs[0]
    def pos(s): return s.n.new('ShaderNodeNewGeometry').outputs['Position']
    def obj(s): return s.n.new('ShaderNodeTexCoord').outputs['Object']
    def polar(s):
        """(arc length at 3 m, height, radius) of a world position"""
        X, Y, Z = s.xyz(s.pos()); return s.m('MULTIPLY', s.m('ARCTAN2', Y, X), 3.), Z, s.m('SQRT', s.m('ADD', s.m('MULTIPLY', X, X), s.m('MULTIPLY', Y, Y)))
    def white(s, v):
        x = s.n.new('ShaderNodeTexWhiteNoise'); s.link(v, x.inputs['Vector']); return x.outputs['Value']
    def bump(s, h, dist=.004, k=.6):
        x = s.n.new('ShaderNodeBump'); x.inputs['Strength'].default_value = k; x.inputs['Distance'].default_value = dist; s.link(h, x.inputs['Height']); s.link(x.outputs[0], s.b.inputs['Normal'])
    def out(s, c=None, r=None, metal=None, coat=None):
        s.link(c, s.b.inputs['Base Color']); s.link(r, s.b.inputs['Roughness']); s.link(metal, s.b.inputs['Metallic'])
        if coat is not None: s.link(coat, s.b.inputs['Coat Weight'])
MATS = {}
def mat(f):
    """memoised material builder"""
    def w(*a, **k):
        key = (f.__name__, a, tuple(sorted(k.items())))
        if key not in MATS:
            m = bpy.data.materials.new(f.__name__+'_'+'_'.join(str(x) for x in a)[:40]); m.use_nodes = True; f(G(m), *a, **k); MATS[key] = m
        return MATS[key]
    return w
def c3(h): return srgb(h) if isinstance(h, str) else h
def mul(c, k): return tuple(min(1, x*k) for x in c)
@mat
def plaster(g, h, rough=.85, mott=.12, bump=.004):
    c = c3(h); p = g.pos(); a = g.noise(p, 1.3, 5, .6); b = g.noise(p, 9, 5, .62)
    g.out(g.mix(g.rng(a, .3, .7), mul(c, 1-mott), mul(c, 1+mott*.4)), rough)
    g.bump(g.m('ADD', b, g.m('MULTIPLY', g.noise(p, 55, 3), .25)), bump, .5)
@mat
def rubble(g, h, dado=None, line=1.05):
    """stone wall under many coats of limewash: rounded lumps, no hard joints"""
    a, z, r = g.polar(); v = g.comb(a, g.m('MULTIPLY', z, 1.75), 0.); q = g.vm('ADD', v, g.vm('MULTIPLY', g.comb(g.noise(v, 2.2), g.noise(v, 2.9), 0.), (.5, .5, 0))); w = g.n.new('ShaderNodeTexVoronoi'); w.feature = 'SMOOTH_F1'; w.inputs['Scale'].default_value = 2.5; w.inputs['Smoothness'].default_value = .35; g.link(q, w.inputs['Vector']); e = g.m('SUBTRACT', 1., g.rng(w.outputs[0], .1, .75))
    n = g.noise(g.pos(), 11, 5); c = c3(h); col = g.mix(e, mul(c, .84), c); col = g.mix(g.rng(g.noise(g.pos(), 1.7, 4), .4, .8), col, mul(c, .86))
    if dado: d = c3(dado); col = g.mix(g.rng(g.m('ADD', g.m('SUBTRACT', z, line), g.m('MULTIPLY', g.m('SUBTRACT', g.noise(g.pos(), 5), .5), .015)), -.004, .004), g.mix(e, mul(d, .8), mul(d, 1.08)), col)
    g.out(col, .72); g.bump(g.m('ADD', e, g.m('MULTIPLY', n, .16)), .06, .75)
@mat
def boards(g, h, w=.11, rough=.45, line=None, above='#efe9dc', z0=0.):
    """painted tongue-and-groove, upright, following the curve; plaster above a given height"""
    a, z, r = g.polar(); f = g.m('FRACT', g.m('DIVIDE', a, w)); gr = g.m('SUBTRACT', 1., g.rng(g.m('ABSOLUTE', g.m('SUBTRACT', f, .5)), .44, .485)); n = g.noise(g.pos(), 6, 4)
    idx = g.white(g.comb(g.m('FLOOR', g.m('DIVIDE', a, w)), 0., 0.)); c = c3(h)
    col = g.mix(gr, mul(c, .3), g.mix(g.m('ADD', g.m('MULTIPLY', idx, .35), g.m('MULTIPLY', n, .4)), mul(c, .88), mul(c, 1.1)))
    ht = gr
    if line is not None:
        u = g.rng(z, line+z0-.002, line+z0+.002); col = g.mix(u, col, c3(above)); ht = g.m('MAXIMUM', gr, u)
    g.out(col, rough); g.bump(ht, .008, .8)
@mat
def wood(g, light='#b98a55', dark='#7f5730', rough=.45, axis=0, coat=.0, scale=1.):
    p = g.vm('MULTIPLY', g.vm('ADD', g.obj(), (3.1, 1.7, .9)), (scale, scale, scale)); st = [22., 22., 22.]; st[axis] = 1.1; q = g.vm('MULTIPLY', p, tuple(st)); st2 = [5., 5., 5.]; st2[axis] = .5; q2 = g.vm('MULTIPLY', p, tuple(st2))
    a = g.noise(q, 1., 5, .65); b = g.noise(q2, 1., 3, .5, .6); t = g.m('ADD', g.m('MULTIPLY', a, .55), g.m('MULTIPLY', b, .6))
    g.out(g.mix(g.rng(t, .32, .82), c3(dark), c3(light)), g.m('ADD', rough-.1, g.m('MULTIPLY', a, .2)), coat=coat); g.bump(a, .0015, .5)
@mat
def planks(g, light='#b88b58', dark='#8a6136', w=.17, rough=.42, ang=0.):
    """floor boards with staggered ends"""
    X, Y, Z = g.xyz(g.pos()); ca, sa = math.cos(ang), math.sin(ang); u = g.m('ADD', g.m('MULTIPLY', X, ca), g.m('MULTIPLY', Y, sa)); v = g.m('SUBTRACT', g.m('MULTIPLY', Y, ca), g.m('MULTIPLY', X, sa))
    row = g.m('FLOOR', g.m('DIVIDE', v, w)); rr = g.white(g.comb(row, 1.3, 0.)); uu = g.m('DIVIDE', g.m('ADD', u, g.m('MULTIPLY', rr, 5.)), 2.3); idx = g.m('FLOOR', uu); rnd = g.white(g.comb(row, idx, 4.))
    gap = g.m('MINIMUM', g.rng(g.m('SUBTRACT', .5, g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', g.m('DIVIDE', v, w)), .5))), .004, .022), g.rng(g.m('SUBTRACT', .5, g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', uu), .5))), .0004, .0016))
    q = g.comb(g.m('ADD', g.m('MULTIPLY', u, 1.2), g.m('MULTIPLY', rnd, 40.)), g.m('MULTIPLY', v, 26.), g.m('MULTIPLY', rnd, 9.)); a = g.noise(q, 1., 5, .62, .5); q2 = g.comb(g.m('ADD', g.m('MULTIPLY', u, .7), g.m('MULTIPLY', rnd, 17.)), g.m('MULTIPLY', v, 7.), rnd); b = g.noise(q2, 1., 3, .5, 1.2)
    t = g.m('ADD', g.m('ADD', g.m('MULTIPLY', a, .5), g.m('MULTIPLY', b, .45)), g.m('MULTIPLY', g.m('SUBTRACT', rnd, .5), .35)); col = g.mix(g.rng(t, .2, .8), c3(dark), c3(light))
    g.out(g.mix(gap, mul(c3(dark), .18), col), g.m('ADD', rough-.08, g.m('MULTIPLY', a, .22))); g.bump(g.m('ADD', gap, g.m('MULTIPLY', a, .12)), .004, .7)
@mat
def flags(g, h='#5d6468', joint='#2c2f31', s=1.7):
    p = g.pos(); X, Y, Z = g.xyz(p); br = g.n.new('ShaderNodeTexBrick'); g.link(g.vm('ADD', p, g.vm('MULTIPLY', g.comb(g.noise(p, 2.), g.noise(p, 2.6), 0.), (.03, .03, 0))), br.inputs['Vector'])
    for k, v in (('Scale', s), ('Mortar Size', .012), ('Mortar Smooth', .3), ('Brick Width', .95), ('Row Height', .62), ('Bias', 0.)): br.inputs[k].default_value = v
    c = c3(h); g.link(mul(c, .72), br.inputs['Color1']); g.link(mul(c, 1.3), br.inputs['Color2']); g.link(c3(joint), br.inputs['Mortar'])
    n = g.noise(p, 5, 6, .65); g.out(g.mix(.45, br.outputs[0], g.mix(g.rng(n, .3, .7), mul(c, .6), mul(c, 1.35)), 'OVERLAY'), g.m('ADD', .32, g.m('MULTIPLY', n, .35))); g.bump(g.m('ADD', g.m('SUBTRACT', 1., br.outputs[1]), g.m('MULTIPLY', n, .4)), .008, .7)
@mat
def tiles(g, h, s=.1, z0=0., line=99., above='#f2efe8', wall=True, vary=.35, grout='#d9d6cc'):
    """hand-glazed square tile"""
    if wall: a, z, r = g.polar(); u, v = a, z
    else: X, Y, Z = g.xyz(g.pos()); u, v, z = X, Y, Z
    U, V = g.m('DIVIDE', u, s), g.m('DIVIDE', g.m('SUBTRACT', v, z0), s); rnd = g.white(g.comb(g.m('FLOOR', U), g.m('FLOOR', V), 0.)); rn2 = g.white(g.comb(g.m('FLOOR', V), g.m('FLOOR', U), 5.))
    d = g.m('MINIMUM', g.m('SUBTRACT', .5, g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', U), .5))), g.m('SUBTRACT', .5, g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', V), .5)))); k = g.rng(d, .012, .035); c = c3(h)
    col = g.mix(rnd, mul(c, 1-vary), mul(c, 1+vary*.6)); col = g.mix(g.m('MULTIPLY', g.noise(g.pos(), 22, 3), .4), col, mul(c, .8)); col = g.mix(k, c3(grout), col); up = g.rng(z, z0+line-.001, z0+line+.001) if line < 90 else 0.
    ro = g.m('SUBTRACT', .75, g.m('MULTIPLY', k, .6)); tilt = g.m('ADD', g.m('MULTIPLY', g.m('SUBTRACT', g.m('FRACT', U), .5), g.m('SUBTRACT', rnd, .5)), g.m('MULTIPLY', g.m('SUBTRACT', g.m('FRACT', V), .5), g.m('SUBTRACT', rn2, .5)))
    ht = g.m('ADD', g.m('ADD', g.m('MULTIPLY', k, .5), g.m('MULTIPLY', tilt, .9)), g.m('MULTIPLY', g.noise(g.pos(), 18, 2), .25))
    if line < 90: col = g.mix(up, col, c3(above)); ro = g.m('ADD', g.m('MULTIPLY', ro, g.m('SUBTRACT', 1., up)), g.m('MULTIPLY', up, .8)); ht = g.m('MULTIPLY', ht, g.m('SUBTRACT', 1., up))
    g.out(col, ro); g.bump(ht, .006, .7)
@mat
def paint(g, h, rough=.35, coat=0.): 
    n = g.noise(g.pos(), 7, 4); c = c3(h); g.out(g.mix(n, mul(c, .9), mul(c, 1.08)), rough, coat=coat); g.bump(g.noise(g.obj(), 60, 2), .0006, .4)
@mat
def metal(g, h, rough=.25, wear=.12): n = g.noise(g.obj(), 9, 5); g.out(g.mix(g.rng(n, .35, .7), mul(c3(h), .72), c3(h)), g.m('ADD', rough-wear/2, g.m('MULTIPLY', n, wear)), 1.)
BRASS = lambda: metal('#c79a4b', .28); COPPER = lambda: metal('#c8714a', .24); IRON = lambda: metal('#2a2b2c', .55)
@mat
def cloth(g, h, weave=380., sheen=.35, stripe=None, sw=.09, axis=0, vary=.14):
    p = g.obj(); X, Y, Z = g.xyz(p); c = c3(h); w = g.m('MULTIPLY', g.m('ADD', g.m('SINE', g.m('MULTIPLY', X, weave*4)), g.m('SINE', g.m('MULTIPLY', g.m('ADD', Y, Z), weave*4))), .25); n = g.noise(p, 5, 5); n2 = g.noise(p, 160, 2)
    col = g.mix(g.m('ADD', g.m('MULTIPLY', n, .6), g.m('MULTIPLY', n2, .4)), mul(c, 1-vary), mul(c, 1+vary))
    if stripe: uvn = g.n.new('ShaderNodeUVMap'); uvn.uv_map = 'UVMap'; u = g.xyz(uvn.outputs[0])[axis]; col = g.mix(g.rng(g.m('ABSOLUTE', g.m('SUBTRACT', g.m('FRACT', g.m('DIVIDE', u, sw)), .5)), .36, .37), col, c3(stripe))
    g.out(col, .9); g.b.inputs['Sheen Weight'].default_value = sheen; g.b.inputs['Sheen Roughness'].default_value = .4; g.bump(g.m('ADD', w, n2), .0012, .5)
@mat
def oilskin(g, h):
    """waxed cotton: mostly dull, a soft shine on the folds, darker where it has creased"""
    p = g.obj(); c = c3(h); n = g.noise(p, 4, 5, .6); f = g.noise(p, 26, 4, .6); w = g.noise(p, 420, 1); g.out(g.mix(g.rng(g.m('ADD', g.m('MULTIPLY', n, .7), g.m('MULTIPLY', f, .3)), .3, .7), mul(c, .66), mul(c, 1.1)), g.m('MULTIPLY_ADD', f, .22, .5)); g.b.inputs['Sheen Weight'].default_value = .15; g.bump(g.m('ADD', f, g.m('MULTIPLY', w, .12)), .006, .5)
@mat
def leather(g, h): p = g.obj(); n = g.noise(p, 3, 4); v = g.n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 130; g.link(p, v.inputs['Vector']); c = c3(h); g.out(g.mix(g.rng(n, .3, .75), mul(c, .6), mul(c, 1.25)), g.m('ADD', .28, g.m('MULTIPLY', n, .28))); g.bump(v.outputs[0], .0012, .5)
@mat
def rug(g, h, h2, h3):
    p = g.obj(); X, Y, Z = g.xyz(p); r = g.m('SQRT', g.m('ADD', g.m('MULTIPLY', X, X), g.m('MULTIPLY', Y, Y))); r = g.m('ADD', r, g.m('MULTIPLY', g.noise(p, 7, 3), .02)); f = g.m('FRACT', g.m('MULTIPLY', r, 2.6)); n = g.noise(p, 90, 3, .7)
    col = g.mix(g.rng(f, .5, .52), c3(h), c3(h2)); col = g.mix(g.rng(g.m('ABSOLUTE', g.m('SUBTRACT', f, .5)), .43, .45), col, c3(h3)); g.out(g.mix(g.m('MULTIPLY', n, .5), col, mul(c3(h), .45)), 1.); g.b.inputs['Sheen Weight'].default_value = .3; g.bump(n, .01, 1.)
@mat
def glass(g, rough=0., tint='#ffffff', ior=1.45): g.out(c3(tint), rough); g.b.inputs['Transmission Weight'].default_value = 1; g.b.inputs['IOR'].default_value = ior
@mat
def pane(g):
    """window glass that light passes straight through, with a faint reflection"""
    t = g.n.new('ShaderNodeBsdfTransparent'); r = g.n.new('ShaderNodeBsdfGlossy'); r.inputs['Roughness'].default_value = 0.; f = g.n.new('ShaderNodeFresnel'); f.inputs[0].default_value = 1.3; x = g.n.new('ShaderNodeMixShader'); g.link(g.m('MULTIPLY', f.outputs[0], .35), x.inputs[0]); g.l.new(t.outputs[0], x.inputs[1]); g.l.new(r.outputs[0], x.inputs[2]); g.l.new(x.outputs[0], g.n['Material Output'].inputs[0])
@mat
def glow(g, h, k): e = g.n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*c3(h), 1); e.inputs[1].default_value = k; g.l.new(e.outputs[0], g.n['Material Output'].inputs[0])
@mat
def shade(g, h, k=.0):
    """lampshade: paper that lets light through"""
    g.out(c3(h), .9); g.b.inputs['Transmission Weight'].default_value = 0.; t = g.n.new('ShaderNodeBsdfTranslucent'); t.inputs[0].default_value = (*c3(h), 1); x = g.n.new('ShaderNodeMixShader'); x.inputs[0].default_value = .5; g.l.new(g.b.outputs[0], x.inputs[1]); g.l.new(t.outputs[0], x.inputs[2]); g.l.new(x.outputs[0], g.n['Material Output'].inputs[0])

# ---------- geometry ----------
def add(name, V, F, m, smooth=35, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0, seg=3, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], [tuple(map(int, f)) for f in F]); me.update()
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); l.data.foreach_set('uv', np.asarray(uv, float)[vi].ravel())
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0) > .5], offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    bm.to_mesh(me); bm.free()
    if smooth: me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(smooth))
    if m: me.materials.append(m)
    o = bpy.data.objects.new(name, me); Ctx.col.objects.link(o); o.location = Ctx.org+Vector(loc); o.rotation_euler = rot; return o
def box(name, size, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=.004, seg=2):
    """loc is the centre of the underside"""
    x, y, z = size[0]/2, size[1]/2, size[2]; V = [(a*x, b*y, c) for c in (0, z) for b in (-1, 1) for a in (-1, 1)]; F = [(0, 1, 3, 2), (4, 5, 7, 6), (0, 1, 5, 4), (2, 3, 7, 6), (0, 2, 6, 4), (1, 3, 7, 5)]
    return add(name, V, F, m, 40, loc, rot, min(bevel, min(size)*.45), seg)
def lathe(name, prof, m, loc=(0, 0, 0), n=48, rot=(0, 0, 0), smooth=40, oval=(1, 1)):
    P = np.asarray(prof, float); a = np.arange(n)/n*tau; V = [(r*math.cos(t)*oval[0], r*math.sin(t)*oval[1], z) for r, z in P for t in a]; F = [(i*n+c, i*n+(c+1) % n, (i+1)*n+(c+1) % n, (i+1)*n+c) for i in range(len(P)-1) for c in range(n)]
    if P[0][0] > 1e-4: F.append(tuple(range(n)))
    if P[-1][0] > 1e-4: F.append(tuple(range((len(P)-1)*n, len(P)*n)))
    o = add(name, V, F, m, smooth, loc, rot); o.visible_shadow = not (m and m.name.startswith('glow'))   # lamps must not shade their own light
    if P[0][0] <= 1e-4 or P[-1][0] <= 1e-4:
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free()
    return o
def cyl(name, r, h, m, loc=(0, 0, 0), rot=(0, 0, 0), n=32, r2=None, bev=.0):
    r2 = r if r2 is None else r2; b = min(bev, h*.4, r*.5); p = [(r-b, 0), (r, b), (r2, h-b), (r2-b, h)] if b else [(r, 0), (r2, h)]; return lathe(name, p, m, loc, n, rot, 50)
def tube(name, pts, r, m, loc=(0, 0, 0), n=14, closed=False, smooth_path=True):
    P = np.asarray(pts, float)
    if smooth_path and len(P) > 2:
        Q = np.vstack([P[-1], P, P[:2]]) if closed else np.vstack([2*P[0]-P[1], P, 2*P[-1]-P[-2]]); out = []
        for i in range(1, len(Q)-2):
            for t in np.linspace(0, 1, 9, endpoint=False): a, b, c, d = Q[i-1:i+3]; out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
        if not closed: out.append(P[-1])
        P = np.array(out)
    T = np.roll(P, -1, 0)-np.roll(P, 1, 0) if closed else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]+1e-9; ref = np.array([0, 0, 1.]) if abs(T[0][2]) < .9 else np.array([1., 0, 0]); V = []; a = np.arange(n)/n*tau; R = np.broadcast_to(r, len(P))
    for p, t, q in zip(P, T, R): x = ref-t*ref.dot(t); x /= np.linalg.norm(x); ref = x; V.append(p+q*(np.cos(a)[:, None]*x+np.sin(a)[:, None]*np.cross(t, x)))
    k = len(P); F = [(i*n+c, i*n+(c+1) % n, ((i+1) % k)*n+(c+1) % n, ((i+1) % k)*n+c) for i in range(k if closed else k-1) for c in range(n)]
    if not closed: F += [tuple(range(n)), tuple(range((k-1)*n, k*n))]
    return add(name, np.concatenate(V), F, m, 60, loc)
def ring(name, r0, r1, z0, z1, a0, a1, m, bevel=0, step=3, loc=(0, 0, 0)):
    """a solid arc: radii, heights, degrees"""
    n = max(1, round(abs(a1-a0)/step)); full = abs(a1-a0) > 359.9; A = np.radians(np.linspace(a0, a1, n+1)); A = A[:-1] if full else A; k = len(A); V = [(r*math.cos(t), r*math.sin(t), z) for t in A for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))]
    F = [(i*4+j, i*4+(j+1) % 4, ((i+1) % k)*4+(j+1) % 4, ((i+1) % k)*4+j) for i in range(k if full else k-1) for j in range(4)]
    if not full: F += [(0, 1, 2, 3), tuple((k-1)*4+j for j in range(4))]
    return add(name, V, F, m, 30, loc, bevel=bevel, seg=2)
def P(r, deg, z=0.): t = math.radians(deg); return (r*math.cos(t), r*math.sin(t), z)
def polar_solid(name, rs, As, zs, keep, m):
    """masonry from a (radius, angle, height) grid; keep(r, angle, z) says which cells are solid. rs may be a function of z for a batter."""
    na, nz, nr = len(As)-1, len(zs)-1, len(rs)-1; full = abs(As[-1]-As[0]-360) < 1e-6; mid = lambda L, i: (L[i]+L[i+1])/2; rf = lambda i, z: rs[i](z) if callable(rs[i]) else rs[i]
    occ = np.array([[[keep(mid([rf(q, mid(zs, k)) for q in range(nr+1)], i), mid(As, j), mid(zs, k)) for k in range(nz)] for j in range(na)] for i in range(nr)], bool); vid = {}; V = []; F = []
    def v(i, j, k):
        j = j % na if full else j; K = (i, j, k)
        if K not in vid: vid[K] = len(V); r = rf(i, zs[k]); V.append(P(r, As[j], zs[k]))
        return vid[K]
    def o(i, j, k):
        if full: j %= na
        return 0 <= i < nr and 0 <= j < na and 0 <= k < nz and occ[i, j, k]
    for i in range(nr):
        for j in range(na):
            for k in range(nz):
                if not occ[i, j, k]: continue
                for d, q in (((-1, 0, 0), ((i, j, k), (i, j+1, k), (i, j+1, k+1), (i, j, k+1))), ((1, 0, 0), ((i+1, j, k), (i+1, j+1, k), (i+1, j+1, k+1), (i+1, j, k+1))), ((0, -1, 0), ((i, j, k), (i+1, j, k), (i+1, j, k+1), (i, j, k+1))), ((0, 1, 0), ((i, j+1, k), (i+1, j+1, k), (i+1, j+1, k+1), (i, j+1, k+1))), ((0, 0, -1), ((i, j, k), (i+1, j, k), (i+1, j+1, k), (i, j+1, k))), ((0, 0, 1), ((i, j, k+1), (i+1, j, k+1), (i+1, j+1, k+1), (i, j+1, k+1)))):
                    if not o(i+d[0], j+d[1], k+d[2]): F.append([v(*c) for c in q])
    return add(name, V, F, m, 30)
def cut(o, y, face, back=False):
    """slice a solid with the plane y and cap it with the cut-face material"""
    bm = bmesh.new(); bm.from_mesh(o.data); o.data.materials.append(face); bm.normal_update()
    r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:]+bm.edges[:]+bm.faces[:], plane_co=(0, y, 0), plane_no=(0, -1 if not back else 1, 0), clear_outer=True)
    ed = [e for e in bm.edges if e.is_boundary]; f = bmesh.ops.holes_fill(bm, edges=ed, sides=0)['faces']
    for q in f: q.material_index = len(o.data.materials)-1; q.smooth = False
    bmesh.ops.triangulate(bm, faces=[q for q in f if len(q.verts) > 4]); bm.to_mesh(o.data); bm.free(); o.data.set_sharp_from_angle(angle=math.radians(30)); return o
def subsurf(o, n=2):
    q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = n; return o
def displace(o, k, size, seed=0):
    t = bpy.data.textures.new('d', 'CLOUDS'); t.noise_scale = size; q = o.modifiers.new('d', 'DISPLACE'); q.texture = t; q.strength = k; q.mid_level = .5; return o
def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
def cushion(name, w, d, h, m, loc, rot=(0, 0, 0), puff=1., n=22, seed=1, crease=.012):
    """a filled cushion: pinched corners, soft top, small creases running in from the seam"""
    rnd = random.Random(seed); V = []; F = []; ph = [rnd.random()*tau for _ in range(6)]
    for side in (1, -1):
        for j in range(n+1):
            for i in range(n+1):
                u, v = i/n*2-1, j/n*2-1; e = ((1-abs(u)**2.6)*(1-abs(v)**2.6)); q = max(e, 0)**.42; pin = 1-.07*(abs(u)**3*(1-abs(v)**2)*0+abs(v*u)**2)*-0; sx = 1-.06*(1-abs(v)**2)*abs(u)**4*-1-.05; sy = 1-.05
                cr = crease*(math.sin(u*9+ph[0]+v*2)*abs(v)**3+math.sin(v*8+ph[1]-u*2)*abs(u)**3)*(1-q*.4)+crease*.5*math.sin(u*3+v*4+ph[2]); V.append((u*w/2*sx*(1-.04*(1-v*v)*abs(u)), v*d/2*sy*(1-.04*(1-u*u)*abs(v)), side*(h/2*q*puff+cr*min(1, e*6))+h/2))
    N = (n+1)**2
    for s_ in (0, 1):
        for j in range(n):
            for i in range(n): a = s_*N+j*(n+1)+i; F.append((a, a+1, a+n+2, a+n+1))
    o = add(name, V, F, m, 0, loc, rot); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); return subsurf(o, 1)
def drape(name, w, d, m, loc, solids, rot=(0, 0, 0), res=.03, frames=45, thick=.012, stiff=8., wrinkle=.02, seed=0, mass=.3, pins=None, fn=None, sub=1, uv=1.):
    """let a sheet of cloth fall on the given objects, then keep the result"""
    nx, ny = int(w/res), int(d/res); rs = np.random.RandomState(seed); k = [(rs.rand(2)*14-7, rs.rand()*tau) for _ in range(7)]; V = []; UV = []
    for j in range(ny+1):
        for i in range(nx+1):
            x, y = (i/nx-.5)*w, (j/ny-.5)*d; z = sum(math.sin(a[0]*x+a[1]*y+p) for a, p in k)*wrinkle/3; V.append(fn(x, y, z) if fn else (x, y, z)); UV.append((x*uv, y*uv))
    F = [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]; o = add(name, V, F, m, 0, loc, rot, uv=UV); o.data.shade_smooth()
    for s_ in solids:
        if not s_.modifiers.get('col'): q = s_.modifiers.new('col', 'COLLISION'); s_.collision.thickness_outer = .012; s_.collision.cloth_friction = 12; s_.collision.damping = .6
    if pins: vg = o.vertex_groups.new(name='pin'); vg.add([i for i, v in enumerate(V) if pins(*v)], 1, 'ADD')
    q = o.modifiers.new('c', 'CLOTH'); st = q.settings; st.quality = 7; st.mass = mass; st.tension_stiffness = st.compression_stiffness = 18; st.shear_stiffness = 8; st.bending_stiffness = stiff; st.air_damping = 2
    if pins: st.vertex_group_mass = 'pin'
    q.collision_settings.distance_min = .01; q.collision_settings.use_self_collision = True; q.collision_settings.self_distance_min = .008; q.point_cache.frame_end = frames
    for f in range(1, frames+1): S.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; S.frame_set(1); me.shade_smooth()
    if thick: t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = thick; t.offset = 1
    return subsurf(o, sub) if sub else o
def area(name, loc, target, size, power, col='#ffffff', spread=180):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size if isinstance(size, tuple) else (size, size); l.energy = power; l.color = c3(col); l.spread = math.radians(spread); o = bpy.data.objects.new(name, l); Ctx.col.objects.link(o); p = Ctx.org+Vector(loc); o.location = p; o.rotation_euler = (Ctx.org+Vector(target)-p).to_track_quat('-Z', 'Y').to_euler(); return o
def point(name, loc, power, col='#ffb978', r=.04):
    l = bpy.data.lights.new(name, 'POINT'); l.energy = power; l.color = c3(col); l.shadow_soft_size = r; o = bpy.data.objects.new(name, l); Ctx.col.objects.link(o); o.location = Ctx.org+Vector(loc); o.visible_camera = o.visible_glossy = o.visible_transmission = False; return o

CHALK_V = {}
def chalk():
    """the cut face: light enough to letter on, dimming with the evening"""
    m = bpy.data.materials.get('chalkface')
    if not m:
        m = bpy.data.materials.new('chalkface'); m.use_nodes = True; g = G(m); p = g.pos(); n = g.noise(p, 2.2, 6, .62); f = g.noise(p, 34, 4, .6); c = srgb('#ece5d6'); tint = g.n.new('ShaderNodeRGB'); tint.name = 'tint'; tint.outputs[0].default_value = (*c, 1)
        t = g.mix(g.rng(g.m('ADD', g.m('MULTIPLY', n, .7), g.m('MULTIPLY', f, .3)), .3, .7), (.86, .86, .86), (1., 1., 1.)); e = g.n.new('ShaderNodeEmission'); g.link(g.mix(1., tint.outputs[0], t, 'MULTIPLY'), e.inputs[0]); e.name = 'em'; d = g.n.new('ShaderNodeBsdfDiffuse'); d.inputs[0].default_value = (.12, .12, .12, 1); ad = g.n.new('ShaderNodeAddShader'); g.l.new(e.outputs[0], ad.inputs[0]); g.l.new(d.outputs[0], ad.inputs[1])
        lp = g.n.new('ShaderNodeLightPath'); x = g.n.new('ShaderNodeMixShader'); g.link(lp.outputs['Is Camera Ray'], x.inputs[0]); g.l.new(d.outputs[0], x.inputs[1]); g.l.new(ad.outputs[0], x.inputs[2]); g.l.new(x.outputs[0], g.n['Material Output'].inputs[0])
    return m
def chalk_set(h, k): m = chalk(); m.node_tree.nodes['tint'].outputs[0].default_value = (*c3(h), 1); m.node_tree.nodes['em'].inputs[1].default_value = k

"""The rock, the sea, the closed tower and its lamp."""
from tower import *
RL = 1.95; LENS_Z = 1.0
def lens_glass():
    m = bpy.data.materials.new('lens'); m.use_nodes = True; g = G(m); b = g.b; b.inputs['Base Color'].default_value = (.97, 1., .98, 1); b.inputs['Roughness'].default_value = 0; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.5
    lp = g.n.new('ShaderNodeLightPath'); t = g.n.new('ShaderNodeBsdfTransparent'); t.inputs[0].default_value = (1., .975, .94, 1); x = g.n.new('ShaderNodeMixShader'); g.link(lp.outputs['Is Shadow Ray'], x.inputs[0]); g.l.new(b.outputs[0], x.inputs[1]); g.l.new(t.outputs[0], x.inputs[2]); g.l.new(x.outputs[0], g.n['Material Output'].inputs[0]); return m
def halo_mat(c, lit):
    """the lamp seen through the lens: white-hot in the middle, amber towards the ends"""
    m = bpy.data.materials.new('halo'); m.use_nodes = True; g = G(m); X, Y, Zz = g.xyz(g.pos()); d = g.m('ABSOLUTE', g.m('SUBTRACT', Zz, Z[6]+c)); k = g.m('POWER', g.m('MAXIMUM', g.m('SUBTRACT', 1., g.m('DIVIDE', d, .85)), 0.), 3.); e = g.n.new('ShaderNodeEmission'); g.link(g.mix(k, srgb('#ff9a3a'), srgb('#fff0cf')), e.inputs[0]); g.link(g.m('MULTIPLY_ADD', k, 14.*lit, .35*lit), e.inputs[1]); g.l.new(e.outputs[0], g.n['Material Output'].inputs[0]); return m
def lantern(lit=1.):
    i = 6; z0 = Z[6]; room('lantern', z0); brass = BRASS(); iron = paint('#e9e4d8', .35, .3); dark = paint('#232a2c', .4); gl = lens_glass(); deck = flags('#8c8478', '#443f39', 1.4)
    ro = rout(z0)
    # corbelled gallery and rail
    lathe('corbel', [(ro-.25, -.585), (ro+.0, -.585), (ro+.1, -.42), (ro+.3, -.3), (ro+.34, -.16), (ro+.62, -.13), (ro+.64, 0), (RL-.1, .001)], LIME, n=120, smooth=25); ring('deckf', RL-.2, ro+.6, .0, .012, 0, 360, deck)
    R = ro+.5
    for h, r in ((1.05, .022), (.72, .012), (.4, .012)): tube('grail', [P(R, a, h) for a in range(0, 360, 6)], r, dark, closed=True, n=10)
    for a in range(0, 360, 12): cyl('post', .016, 1.06, dark, P(R, a, 0), n=10)
    # low wall, glazing with leaning astragals, dome
    lathe('murette', [(RL-.14, 0), (RL+.06, 0), (RL+.06, .62), (RL+.1, .66), (RL+.1, .72), (RL-.14, .72)], LIME, n=96, smooth=30); zt = 3.0; lathe('panes', [(RL, .72), (RL, zt)], pane(), n=96); lathe('ring', [(RL-.05, zt-.06), (RL+.06, zt-.06), (RL+.06, zt+.05), (RL-.05, zt+.05)], iron, n=96, smooth=30)
    n = 12
    for k in range(n):
        for s_ in (1, -1): tube('astr', [P(RL+.004, k*360/n+s_*t*360/n*1., .72+t*(zt-.72)) for t in np.linspace(0, 1, 9)], .017, iron, n=8, smooth_path=False)
    for z in (1.48, 2.24): tube('hr', [P(RL+.004, a, z) for a in range(0, 360, 6)], .012, iron, closed=True, n=8)
    cop = paint('#7f9c8c', .5); lathe('dome', [(RL+.2, zt+.03), (RL+.24, zt+.08), (RL+.12, zt+.16), (RL-.05, zt+.42), (RL-.45, zt+.82), (RL-1., zt+1.1), (.32, zt+1.24), (.24, zt+1.3), (.24, zt+1.5), (.3, zt+1.54), (.27, zt+1.72), (.12, zt+1.86), (0, zt+1.9)], cop, n=96, smooth=30); lathe('under', [(RL+.05, zt+.04), (RL-.4, zt+.6), (0, zt+.85)], paint('#efdcbc', .5), n=64); cyl('rod', .015, .9, dark, (0, 0, zt+1.85), n=8)
    for k in range(n): tube('rib', [P(r, k*360/n, zt+z) for r, z in ((RL+.13, .17), (RL-.04, .43), (RL-.44, .83), (RL-.99, 1.11), (.33, 1.25))], .018, cop, n=8)
    # the lens: a belt of stepped rings with prisms above and below, in a brass frame
    lathe('ped', [(.5, 0), (.5, .1), (.3, .16), (.3, .6), (.5, .72), (.62, .74), (.62, .82), (0, .82)], paint('#24483a', .3, .5), n=64, smooth=30); zl = .84; Hl = 1.72; c = zl+Hl/2; pr = []; rin = .56
    for k in range(-3, 4):   # belt
        z = c+k*.085; a = abs(k)*.018; pr.append(('b', z-.041, z+.041, .60-.004*abs(k), k))
    def prism(z0, z1, r, tilt, th): lathe('prism', [(r-th, z0), (r+tilt, z0+.004), (r+(0 if tilt > 0 else 0)+.004, (z0+z1)/2+.0), (r-abs(tilt)*.2, z1-.004), (r-th, z1)], gl, n=96, smooth=20)
    lathe('eye', [(rin, c-.075), (.60, c-.075), (.635, c-.04), (.645, c), (.635, c+.04), (.60, c+.075), (rin, c+.075)], gl, n=96, smooth=60)
    for k in range(1, 5):
        for s_ in (1, -1): z = c+s_*(.075+.055*(k-.5)); o = [(rin, z-.025), (.60 if s_ > 0 else .632, z-.025), (.632 if s_ > 0 else .60, z+.025), (rin, z+.025)]; o = [(rin, z-.025), (.634 if s_ > 0 else .598, z-.025), (.598 if s_ > 0 else .634, z+.025), (rin, z+.025)]; lathe('dio', o, gl, n=96, smooth=20)
    for k in range(8):
        for s_ in (1, -1): z = c+s_*(.335+.062*k); r = .60-.021*k-.0022*k*k; lathe('cat', [(r-.075, z-s_*.012), (r+.012, z-.026), (r-.006, z+.026)][::1]+[(r-.075, z+s_*.0121)], gl, n=96, smooth=20)
    for k in range(8): a = k*45+10; tube('fr', [P(.665, a, c-.31), P(.665, a, c+.31)], .013, brass, smooth_path=False, n=8); tube('fr', [P(.665, a, c+.31), P(.60, a, c+.55), P(.44, a, c+.83)], .012, brass, n=8); tube('fr', [P(.665, a, c-.31), P(.60, a, c-.55), P(.44, a, c-.83)], .012, brass, n=8)
    for z, r in ((c+.31, .665), (c-.31, .665), (c+.84, .44), (c-.84, .44)): tube('rg', [P(r, a, z) for a in range(0, 360, 6)], .016, brass, closed=True, n=10)
    if lit:
        lp_ = lathe('lamp', [(0, 0), (.045, .02), (.055, .1), (.045, .18), (0, .2)], glow('#ffe3b0', 260*lit), (0, 0, c-.1), 24); lp_.visible_shadow = False; point('light', (0, 0, c), 900*lit, '#ffd9a0', .1)
        hl = lathe('halo', [(.22, c-.8), (.22, c+.8)], halo_mat(c, lit), n=48); hl.visible_shadow = False; Ctx.col.objects.link(area('up', (0, 0, 1.2), (0, 0, 9), 1.6, 160*lit, '#ffcf96')) if False else None; point('dome', (0, 0, 3.05), 90*lit, '#ffc98a', .2); point('deckl', (0, -RL-.55, 1.6), 16*lit, '#ffc080', .3)
    return c
def beam(ang, power=.5, length=150., c=2.5, soft=1., r0=.34, spread=.045):
    """a shaft of light in sea haze: lit fog, so its rim melts away and it thins with distance"""
    m = bpy.data.materials.new('beam'); m.use_nodes = True; g = G(m); g.n.remove(g.b); X, Y, Zz = g.xyz(g.obj()); rad = g.m('MULTIPLY_ADD', X, spread, r0); r = g.m('DIVIDE', g.m('SQRT', g.m('ADD', g.m('MULTIPLY', Y, Y), g.m('MULTIPLY', Zz, Zz))), rad)
    core = g.m('EXPONENT', g.m('MULTIPLY', g.m('MULTIPLY', r, r), -4.2/soft)); near = g.rng(X, .5, 2.4); q = g.m('DIVIDE', r0, rad); fall = g.m('MULTIPLY', g.m('MULTIPLY', q, near), g.m('SUBTRACT', 1., g.rng(X, length*.25, length))); v = g.n.new('ShaderNodeEmission'); v.inputs[0].default_value = (*srgb('#ffdfae'), 1); g.link(g.m('MULTIPLY', g.m('MULTIPLY', core, fall), power), v.inputs[1]); g.l.new(v.outputs[0], g.n['Material Output'].inputs['Volume'])
    n = 40; R1 = (r0+spread*length)*1.25; V = [(x, k*math.cos(t_), k*math.sin(t_)) for x, k in ((.4, r0*1.4), (length, R1)) for t_ in np.arange(n)/n*tau]; F = [(k, (k+1) % n, n+(k+1) % n, n+k) for k in range(n)]+[tuple(range(n)), tuple(range(n, 2*n))]; o = add('beam', V, F, m, 0, (0, 0, Z[6]+c-Ctx.org.z), (0, 0, ang)); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False; return o
def rock():
    Ctx.org = Vector((0, 0, 0)); m = bpy.data.materials.new('rock'); m.use_nodes = True; g = G(m); p = g.pos(); X, Y, Zz = g.xyz(p); n = g.noise(p, .9, 9, .62); n2 = g.noise(g.vm('MULTIPLY', p, (1, 1, 2.6)), 2.6, 8, .68); c = g.mix(g.rng(n, .35, .68), srgb('#3a3b3c'), srgb('#7f7d78')); c = g.mix(g.m('MULTIPLY', g.rng(n2, .56, .72), .55), c, srgb('#9b8a55')); wet = g.m('SUBTRACT', 1., g.rng(g.m('ADD', Zz, g.m('MULTIPLY', n, 1.3)), -1.1, .3)); c = g.mix(wet, c, srgb('#1b201f')); g.out(c, g.m('SUBTRACT', .85, g.m('MULTIPLY', wet, .55))); g.bump(g.m('ADD', n2, n), .16, 1.)
    from mathutils import noise as N
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=440, y_subdivisions=330, size=2); o = bpy.context.object; o.name = 'rock'; ca, sa = math.cos(.35), math.sin(.35)
    for v in o.data.vertices:   # broken granite: big jointed blocks standing at different heights, worn at the edges
        x, y = v.co.x*17.5, v.co.y*12.5; w = N.noise_vector(Vector((x*.35, y*.35, 2.)))*.55; u, t = (x+w.x)*ca+(y+w.y)*sa, (y+w.y)*ca-(x+w.x)*sa; r = math.hypot(x/15.5, (y-1)/10.5)*(1+.16*N.noise(Vector((x*.22, y*.22, 7.))))
        h = 2.5*(1-min(1.5, r)**2.6)+N.fractal(Vector((x*.17, y*.17, 3.1)), 1., 2., 4)*1.1
        for s_, k in ((2.9, 1.15), (1.2, .34)): f, pt = N.voronoi(Vector((u/s_, t/(s_*.62), s_))); q = pt[0]; e = min(1, (f[1]-f[0])/.16); h += (N.cell(Vector((q.x*7.3, q.y*7.3, 1.)))-.5)*k*e*(2-e)-.22*k*(1-e)
        h += N.fractal(Vector((x*1.6, y*1.6, 5.)), .8, 2.1, 5)*.09; d = math.hypot(x, y)
        if d < 6.8: k = min(1, max(0, (d-5.)/1.8)); h = .02+(h-.02)*k*k*(3-2*k)
        if y < 0: k = min(1, max(0, (abs(x)-1.5)/1.6)); k = k*k*(3-2*k); land = .02 if d < 9 else .02-.32*(d-9); h = min(h, land)*(1-k)+h*k if d < 13 else h     # a clear way up from the landing
        v.co = (x, y, max(h, -6))
    o.data.shade_smooth(); o.data.materials.append(m); S.collection.objects.unlink(o) if o.name in S.collection.objects else None; Ctx.col.objects.link(o); return o
def closed():
    """the whole tower with nothing cut away, for the first and last views"""
    room('whole', 0); As = list(range(0, 361, 3)); zs = [0, Z[1]]+[z for i in range(1, 6) for z in (Z[i]+SILL, Z[i]+HEAD)]+[Z[6]-.55]; dz = 2.18
    front = {1: [(210, 225)], 2: [(258, 276)], 3: [(294, 312)], 4: [(237, 255)], 5: [(261, 279)]}
    allw = {i: WIN[i]+front[i] for i in WIN}; zs = sorted(set(zs+[Z[1]+dz])); door = (261, 279)
    def keep(r, a, z):
        for i, w in allw.items():
            if Z[i]+SILL < z < Z[i]+HEAD and any(p < a < q for p, q in w): return False
        return not (door[0] < a < door[1] and Z[1] < z < Z[1]+dz)
    w = polar_solid('whole', [lambda z: rout(z)-.62, rout], As, zs, keep, LIME)
    for i, ws in allw.items():
        Ctx.org = Vector((0, 0, Z[i]))
        for a, b in ws:
            window(i, a, b, '#e9e4d8'); ring('gl', RI[i]-.1, RI[i]-.08, SILL-.2, HEAD+.2, a-6, b+6, glow({1: '#ffc071', 2: '#ffb765', 3: '#ffc98c', 4: '#ff9f4a', 5: '#ffb477'}[i], {1: .5, 2: .9, 3: .7, 4: .9, 5: .9}[i]*GLOW))
    Ctx.org = Vector((0, 0, Z[1])); ro = rout(Z[1]+1); ring('door', ro-.42, ro-.36, 0, dz, door[0], door[1], boards('#274a55', .14, .35)); ring('arch', ro-.02, ro+.06, dz, dz+.16, door[0]-3, door[1]+3, LIME, .02, 2); ring('sill', ro-.5, ro+.1, -.12, 0, door[0]-3, door[1]+3, LIME, .02, 2)
    # stone steps from the rock up to the door
    Ctx.org = Vector((0, 0, 0)); rs = 12; st = flags('#8d8f8a', '#5a5c5a', .9)
    for k in range(rs): box('step', (1.7, .34*(rs-k)+.6, Z[1]/rs+.001), st, (0, -ro-.0-(.34*(rs-k)+.6)/2+.25, k*Z[1]/rs), bevel=.012)
    for sx in (-.8, .8): tube('srail', [(sx, -ro-.35, Z[1]+.95), (sx, -ro-.34*rs-.2, 1.0)], .018, paint('#232a2c', .4), smooth_path=False); [cyl('sp', .012, .95, paint('#232a2c', .4), (sx, -ro-.35-.34*k, Z[1]-k*Z[1]/rs), n=8) for k in range(0, rs, 2)]
GLOW = 1.
def ocean(t=0., res=11, size=70, wind=6., chop=.9, amp=.55, seed=3):
    Ctx.org = Vector((0, 0, 0)); me = bpy.data.meshes.new('sea'); o = bpy.data.objects.new('ocean', me); Ctx.col.objects.link(o); q = o.modifiers.new('o', 'OCEAN'); q.geometry_mode = 'GENERATE'; q.repeat_x = q.repeat_y = 5; q.resolution = q.viewport_resolution = res; q.spatial_size = size; q.wind_velocity = wind; q.choppiness = chop; q.wave_scale = amp; q.wave_scale_min = .02; q.random_seed = seed; q.time = t; q.wave_alignment = .3; q.wave_direction = 1.3; q.use_normals = False
    m = bpy.data.materials.new('sea'); m.use_nodes = True; g = G(m); p = g.pos(); g.out(srgb('#0e3a42'), .07); g.b.inputs['IOR'].default_value = 1.33; n = g.noise(g.vm('MULTIPLY', p, (1.2, 2.2, 1)), 1.2, 6, .6); g.bump(n, .05, .6)
    X, Y, Zz = g.xyz(p); d = g.m('SQRT', g.m('ADD', g.m('POWER', g.m('DIVIDE', X, 15.2), 2.), g.m('POWER', g.m('DIVIDE', g.m('SUBTRACT', Y, 1.), 10.6), 2.))); fo = g.m('MULTIPLY', g.m('SUBTRACT', 1., g.rng(g.m('ADD', d, g.m('MULTIPLY', g.noise(p, .5, 4), .5)), 1.12, 1.42)), g.rng(g.noise(g.vm('MULTIPLY', p, (1, 1, 0)), 1.6, 8, .7), .44, .58)); g.link(g.mix(g.m('MULTIPLY', fo, .8), srgb('#0e3a42'), srgb('#d9dfd8')), g.b.inputs['Base Color']); g.link(g.m('MULTIPLY_ADD', fo, .7, .07), g.b.inputs['Roughness'])
    me.materials.append(m); o.location = (-size*2, -size*1.1, -1.9); me.shade_smooth(); return o

"""The whole climb. python film.py tall|wide OUT [--list 0,40,80 | --part 0/2] [--w 780] [--spp 8]"""
import argparse, os, sys; ap = argparse.ArgumentParser(); ap.add_argument('kind'); ap.add_argument('out'); ap.add_argument('--list'); ap.add_argument('--q'); ap.add_argument('--part', default='0/1'); ap.add_argument('--w', type=int); ap.add_argument('--spp', type=int, default=8); ap.add_argument('--threads', type=int, default=0); ap.add_argument('--depth', action='store_true', help='how far away everything is, as small EXR pictures, in place of the colours')
A = ap.parse_args()
from shot import *; import light, outside as O, path as PA
NAMES = {1: 'hall', 2: 'kitchen', 3: 'bath', 4: 'library', 5: 'bedroom'}; HERE = os.path.dirname(os.path.abspath(__file__)); t0 = time.time()
climb, pics = PA.pictures(A.kind); EVB = .8
# ---------- rooms, with their light already worked out ----------
NAMES = {i: n for i, n in NAMES.items() if os.path.exists(f'{HERE}/baked/{n}.blend')}; print(NAMES)
for i, n in NAMES.items():
    with bpy.data.libraries.load(f'{HERE}/baked/{n}.blend') as (src, dst): dst.collections = [n]
    c = bpy.data.collections[n]; S.collection.children.link(c); gain = 2**(light.EV[i]-EVB)
    for o in c.objects:
        if o.type == 'LIGHT': o.data.energy *= gain; o.light_linking.receiver_collection = c
    r = bpy.data.objects[f'room{i}']; bm = bmesh.new(); bm.from_mesh(r.data)   # the outside skin is built separately
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if (lambda q: q.xy.length > T.rout(q.z)-.03 or (abs(f.normal.z) > .9 and q.xy.length > T.RI[i]-.02 and min(abs(q.z-T.Z[i]+T.TH), abs(q.z-T.Z[i]-T.H+T.TH)) < .004 and f.calc_area() > .01 and 'plaster' not in (r.data.materials[f.material_index].name if f.normal.z < 0 and q.xy.length < T.RI[i] else '')))(f.calc_center_median())], context='FACES'); bm.to_mesh(r.data); bm.free()
    for o in c.objects:   # bare bulbs seen in a reflection come out as grains; their lamps already give the highlights
        if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('glow'): o.visible_glossy = o.visible_diffuse = False
        if o.type == 'MESH' and o.data.materials and o.data.materials[0].name.startswith('shade'): o.visible_glossy = False
    for m in r.data.materials:
        for e in m.node_tree.nodes:
            if e.type == 'EMISSION' and m.name.endswith(f'@{i}'): e.inputs[1].default_value = gain
# ---------- skies ----------
def sky_nodes(g, d, top, mid, low, glow, az, stars=0.):
    """dusk by direction; colours may be sockets, so the hour can move"""
    X, Y, E = g.xyz(d); c = g.mix(g.rng(E, 0., .075), low, mid); c = g.mix(g.rng(E, .035, .3), c, top)
    q = g.comb(g.m('MULTIPLY', X, 3.), g.m('MULTIPLY', Y, 3.), g.m('MULTIPLY', g.m('POWER', g.m('MAXIMUM', E, .0001), .6), 26.)); n = g.noise(q, 1., 7, .58, .4); band = g.m('MULTIPLY', g.rng(n, .47, .66), g.m('MULTIPLY', g.rng(E, .002, .02), g.m('SUBTRACT', 1., g.rng(E, .2, .6))))
    a = math.radians(az); g.vm('DOT_PRODUCT', d, (math.cos(a), math.sin(a), .03)); dp = g.n[-1].outputs['Value']; gl = g.m('MULTIPLY', g.m('POWER', g.m('MAXIMUM', dp, 0.), 9.), g.m('SUBTRACT', 1., g.rng(E, .0, .28))); c = g.mix(gl, c, glow); lit = g.mix(g.rng(E, .0, .12), glow, low); dark = g.mix(1., top, (.8, .8, .8), 'MULTIPLY'); c = g.mix(g.m('MULTIPLY', band, .7), c, g.mix(g.m('MULTIPLY_ADD', gl, .8, .15), dark, lit))
    if stars is not None:
        v = g.n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 160; g.link(d, v.inputs['Vector']); s_ = g.m('MULTIPLY', g.m('SUBTRACT', 1., g.rng(v.outputs[0], .0, .07)), g.m('POWER', g.xyz(v.outputs[1])[0], 6.)); s_ = g.m('MULTIPLY', g.m('MULTIPLY', s_, g.m('SUBTRACT', 1., band)), g.rng(E, .03, .3)); c = g.mix(1., c, g.vm('SCALE', (1., 1., 1.08), None), 'ADD'); sc = g.n[-2] if g.n[-1].bl_idname == 'ShaderNodeMix' else g.n[-1]; g.link(g.m('MULTIPLY', s_, stars), sc.inputs['Scale'])
    return c
def window_view(i):
    """what this window looks out on, at this room's own hour: sky above the horizon, water below"""
    k = light.SKY[i]; m = bpy.data.materials.new(f'view{i}'); m.use_nodes = True; g = G(m); g.n.remove(g.b); inc = g.n.new('ShaderNodeNewGeometry').outputs['Incoming']; d = g.vm('SCALE', inc, None); g.n[-1].inputs['Scale'].default_value = -1.
    glow = k.get('glow') or k['mid']; up = sky_nodes(g, d, c3(k['top']), c3(k['mid']), c3(k['low']), c3(glow), k.get('az', 96), k.get('stars', 0.) if i == 5 else None); X, Y, E = g.xyz(d); dep = g.m('MAXIMUM', g.m('MULTIPLY', E, -1.), .0008)
    p = g.comb(g.m('DIVIDE', X, dep), g.m('MULTIPLY', g.m('DIVIDE', Y, dep), 2.2), 0.); n = g.noise(g.vm('MULTIPLY', p, (.9, .9, 1.)), 1., 5, .6); shine = g.m('MULTIPLY', g.m('SUBTRACT', 1., g.rng(dep, .0, .22)), .62); sea_ = g.mix(shine, srgb('#0c2f39') if i < 4 else srgb('#08182b'), g.mix(.25, c3(k['low']), c3(k['mid']))); sea_ = g.mix(g.m('MULTIPLY', g.rng(n, .42, .7), g.rng(dep, .002, .05)), sea_, g.mix(.65, sea_, srgb('#06151d')))
    e = g.n.new('ShaderNodeEmission'); g.link(g.mix(g.rng(E, -.0012, .0012), sea_, up), e.inputs[0]); e.inputs[1].default_value = k['k']*2**(light.EV[i]-EVB); g.l.new(e.outputs[0], g.n['Material Output'].inputs[0]); return m
for i, n in NAMES.items():
    v = window_view(i)
    for o in bpy.data.collections[n].objects:
        if o.name.startswith('pane'): o.data.materials.clear(); o.data.materials.append(v)
for m in bpy.data.materials:   # paper shades glow, they don't burn out
    if m.name.startswith('shade'):
        for n in m.node_tree.nodes:
            if n.type in ('BSDF_TRANSLUCENT', 'BSDF_PRINCIPLED'): k = n.inputs[0]; k.default_value = (*[x*.17 for x in k.default_value[:3]], 1)
mm = bpy.data.materials.new('mirror'); mm.use_nodes = True; g = G(mm); g.n.remove(g.b); X, Y, Z_ = g.xyz(g.obj()); e = g.n.new('ShaderNodeEmission'); g.link(g.mix(g.rng(g.m('ADD', X, g.m('MULTIPLY', Y, .5)), -.3, .3), srgb('#d9c3b2'), srgb('#8f8f95')), e.inputs[0]); e.inputs[1].default_value = .55; g.l.new(e.outputs[0], g.n['Material Output'].inputs[0])
for o in bpy.data.objects:   # the glass shows the soft evening side of the room
    if o.name.startswith('mir'): o.data.materials.clear(); o.data.materials.append(mm)
wm = bpy.data.materials.new('bathwater'); wm.use_nodes = True; g = G(wm); g.n.remove(g.b); t_ = g.n.new('ShaderNodeBsdfTransparent'); t_.inputs[0].default_value = (.62, .84, .82, 1); gl = g.n.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = .03; fr_ = g.n.new('ShaderNodeFresnel'); fr_.inputs[0].default_value = 1.33; x_ = g.n.new('ShaderNodeMixShader'); g.l.new(fr_.outputs[0], x_.inputs[0]); g.l.new(t_.outputs[0], x_.inputs[1]); g.l.new(gl.outputs[0], x_.inputs[2]); g.l.new(x_.outputs[0], g.n['Material Output'].inputs[0])
for o in bpy.data.objects:
    if o.name == 'water': o.data.materials.clear(); o.data.materials.append(wm)
W = bpy.data.worlds.new('W'); S.world = W; W.use_nodes = True; g = G.__new__(G); g.t = W.node_tree; g.n = g.t.nodes; g.l = g.t.links; HUE = {}
for k in ('top', 'mid', 'low', 'glow'): r = g.n.new('ShaderNodeRGB'); HUE[k] = r.outputs[0]
ST = g.n.new('ShaderNodeValue'); bg = g.n.get('Background') or g.n.new('ShaderNodeBackground'); g.link(sky_nodes(g, g.n.new('ShaderNodeTexCoord').outputs['Generated'], HUE['top'], HUE['mid'], HUE['low'], HUE['glow'], 118, ST.outputs[0]), bg.inputs[0]); wo = g.n.get('World Output') or g.n.new('ShaderNodeOutputWorld'); g.l.new(bg.outputs[0], wo.inputs[0]); W.cycles.sampling_method = 'MANUAL'; W.cycles.sample_map_resolution = 256
R = PA.ROOM; mids = {i: sum(R[i])/2 for i in R}
HOURS = [(0., dict(top='#3f74a6', mid='#c9c9bd', low='#ffd9a4', glow='#ffb35c', k=1.0, sun=3.2, moon=0, stars=0)), (.6, dict(top='#3f74a6', mid='#c9c9bd', low='#ffd9a4', glow='#ffb35c', k=1.0, sun=3.2, moon=0, stars=0))]
for i in R: k = light.SKY[i]; HOURS.append((mids[i], dict(top=k['top'], mid=k['mid'], low=k['low'], glow=k.get('glow') or k['mid'], k=k['k'], sun={1: 3., 2: 2., 3: .9, 4: .15, 5: 0}[i], moon={4: .25, 5: .7}.get(i, 0), stars={5: 4.}.get(i, 0))))
HOURS += [(9.6, dict(top='#050d22', mid='#10234a', low='#2f5486', glow='#2f5486', k=.75, sun=0, moon=1., stars=8.)), (PA.END, dict(top='#050c20', mid='#10203f', low='#2b4870', glow='#2b4870', k=.6, sun=0, moon=1., stars=8.))]
def hour(q):
    q = min(max(q, HOURS[0][0]), HOURS[-1][0]); j = max(1, next(n for n, h in enumerate(HOURS) if h[0] >= q)); a, b = HOURS[j-1], HOURS[j]; t = (q-a[0])/(b[0]-a[0]); return {k: (tuple(x+(y-x)*t for x, y in zip(c3(a[1][k]), c3(b[1][k]))) if k in HUE else a[1][k]+(b[1][k]-a[1][k])*t) for k in a[1]}
# ---------- the cut face: one skin for the whole tower, cream at the foot and night blue at the top ----------
F = bpy.data.materials.new('cutface'); F.use_nodes = True; g = G(F); g.n.remove(g.b); p = g.pos(); Zz = g.xyz(p)[2]; r = g.n.new('ShaderNodeValToRGB'); z0, z1 = 1.5, 20.6; g.link(g.m('DIVIDE', g.m('SUBTRACT', Zz, z0), z1-z0), r.inputs[0]); el = r.color_ramp.elements
stops = [((T.Z[i]+.6-z0)/(z1-z0), tuple(x*light.FACE[i][1]*1.0 for x in c3(light.FACE[i][0]))) for i in range(1, 6)]
while len(el) < len(stops): el.new(.5)
for e, (a, c) in zip(el, stops): e.position = a; e.color = (*c, 1)
t = g.mix(g.rng(g.m('ADD', g.m('MULTIPLY', g.noise(p, 2.2, 5, .62), .7), g.m('MULTIPLY', g.noise(p, 34, 3, .6), .3)), .3, .7), (.88, .88, .88), (1., 1., 1.)); e = g.n.new('ShaderNodeEmission'); g.link(g.mix(1., r.outputs[0], t, 'MULTIPLY'), e.inputs[0]); LATE = g.n.new('ShaderNodeValue'); LATE.outputs[0].default_value = 1; tint = g.mix(LATE.outputs[0], (.10, .14, .26), (1., 1., 1.)); e2 = g.mix(1., e.inputs[0].links[0].from_socket, tint, 'MULTIPLY'); g.link(e2, e.inputs[0]); g.l.new(e.outputs[0], g.n['Material Output'].inputs[0])
# ---------- outside ----------
def granite():
    """the footing: big grey blocks, tight joints"""
    m = bpy.data.materials.new('granite'); m.use_nodes = True; g = G(m); a, z, r = g.polar(); br = g.n.new('ShaderNodeTexBrick'); p = g.pos(); X, Y, Z_ = g.xyz(p); rad = g.m('SUBTRACT', 1., g.rng(Z_, 1.71, 1.75)); g.link(g.comb(a, g.m('ADD', g.m('MULTIPLY', z, rad), g.m('MULTIPLY', g.m('SUBTRACT', 1., rad), .2)), 0.), br.inputs['Vector'])
    for k, v in (('Scale', 1.), ('Mortar Size', .012), ('Mortar Smooth', .4), ('Brick Width', .62), ('Row Height', .285), ('Bias', 0.)): br.inputs[k].default_value = v
    g.link(srgb('#8b8a85'), br.inputs['Color1']); g.link(srgb('#a7a39a'), br.inputs['Color2']); g.link(srgb('#55534e'), br.inputs['Mortar']); n = g.noise(p, 3.2, 7, .68); f = g.noise(p, 42, 4, .7); g.out(g.mix(.55, br.outputs[0], g.mix(g.rng(g.m('ADD', g.m('MULTIPLY', n, .6), g.m('MULTIPLY', f, .4)), .32, .68), srgb('#5c5b57'), srgb('#c2beb4')), 'OVERLAY'), .85); g.bump(g.m('ADD', g.m('SUBTRACT', 1., br.outputs[1]), g.m('MULTIPLY', f, .25)), .02, .7); return m
Ctx.org = Vector((0, 0, 0)); out = bpy.data.collections.new('outside'); S.collection.children.link(out); Ctx.col = out; LIME = T.LIME; base = [0, 1.8]
front = {1: [(210, 225)], 2: [(258, 276)], 3: [(294, 312)], 4: [(237, 255)], 5: [(261, 279)]}; door = (261, 279); dz = 2.18
def skin(nm, wins, r0, r1, door_=None):
    zs = sorted(set([1.8, T.Z[1]]+([T.Z[1]+dz] if door_ else [])+[z for i in range(1, 6) for z in (T.Z[i]+T.SILL, T.Z[i]+T.HEAD)]+[T.Z[6]-.55]))
    def keep(r, a, z):
        if door_ and door_[0] < a < door_[1] and T.Z[1] < z < T.Z[1]+dz: return False
        return not any(T.Z[i]+T.SILL < z < T.Z[i]+T.HEAD and any(p < a < q for p, q in w) for i, w in wins.items())
    return polar_solid(nm, [r0, r1], list(range(0, 361, 3)), zs, keep, LIME)
bk = T.cut(skin('back', T.WIN, lambda z: T.rout(z)-.03, lambda z: T.rout(z)+.004), T.CUT, F); lathe('plinth', [(T.rout(0)+.12, 0), (T.rout(1.72)+.12, 1.7), (T.rout(1.8)+.06, 1.8), (3., 1.8)], granite(), n=160, smooth=30)
room('shell', 0); sh = bpy.data.collections['shell']; fr = skin('front', front, lambda z: T.rout(z)-(.27 if z < 8 else max(.17, .27-(z-8)*.013)), lambda z: T.rout(z)+.018, door); T.cut(fr, T.CUT, F, back=True)
for i, ws in front.items():
    Ctx.org = Vector((0, 0, T.Z[i])); [T.window(i, a, b, '#e9e4d8') for a, b in ws]
Ctx.org = Vector((0, 0, T.Z[1])); ro = T.rout(T.Z[1]+1); ring('door', ro-.34, ro-.28, 0, dz, door[0], door[1], boards('#274a55', .14, .35)); ring('arch', ro-.02, ro+.07, dz, dz+.16, door[0]-3, door[1]+3, LIME, .02, 2)
TURNS = [(o, o.matrix_world.copy()) for o in sh.objects]; bpy.context.view_layer.update(); TURNS = [(o, o.matrix_world.copy()) for o in sh.objects]
room('steps', 0); st = bpy.data.collections['steps']; ro = T.rout(T.Z[1]); rs = 12; gm = flags('#8d8f8a', '#5a5c5a', .9); dk = paint('#232a2c', .4)
for k in range(rs): box('step', (1.7, .34*(rs-k)+.6, T.Z[1]/rs+.001), gm, (0, -ro-(.34*(rs-k)+.6)/2+.12, k*T.Z[1]/rs), bevel=.012)
for sx in (-.8, .8): tube('srail', [(sx, -ro-.35, T.Z[1]+.95), (sx, -ro-.34*rs-.2, 1.0)], .018, dk, smooth_path=False); [cyl('sp', .012, .95, dk, (sx, -ro-.35-.34*k, T.Z[1]-k*T.Z[1]/rs), n=8) for k in range(0, rs, 2)]
STEPS = [(o, o.location.copy()) for o in st.objects]
Ctx.col = out; O.rock(); c = O.lantern(1.); LAN = bpy.data.collections['lantern']; Ctx.col = out; Ctx.org = Vector((0, 0, 0)); oc = O.ocean(res=11, size=90); oc.location.y = -110; far = sea(size=4000.); far.location.z = -.9
B = [O.beam(0, .5, c=c) for _ in range(2)]; [setattr(b.rotation_euler, 'z', 0) for b in B]; bp = [next(n for n in b.data.materials[0].node_tree.nodes if n.type == 'EMISSION') for b in B]
sun = bpy.data.lights.new('sun', 'SUN'); sun.color = srgb('#ffc58a'); sun.angle = .02; so = bpy.data.objects.new('sun', sun); S.collection.objects.link(so); so.rotation_euler = (math.radians(72), 0, math.radians(-62))
Ctx.col = S.collection; moon = area('moon', (-30, -40, 42), (0, 0, 12), 14, 1., '#8fb0ff'); m2 = area('moon2', (-11, -9, T.Z[6]+9), (0, 0, T.Z[6]+3), 5, 1., '#8fb0ff'); ext = bpy.data.collections.new('ext'); [ext.children.link(q) for q in (out, sh, st, LAN)]
for o in (so, moon): o.light_linking.receiver_collection = ext
m2.light_linking.receiver_collection = LAN
for m in bpy.data.materials:   # any cut face made elsewhere wears the same skin
    if m.name.startswith('chalkface'): m.user_remap(F)
# ---------- camera and render ----------
cam = camera((0, -40, 3.4), (0, 0, 3.4), lens=36); L = PA.LOOK[A.kind]; cam.data.lens = 36*L['fw']/PA.OVER; w = A.w or {'tall': 780, 'wide': 1440}[A.kind]; w = round(w*PA.OVER/2)*2; h = round(w/L['aspect']/2)*2
setup(w, h, A.spp, thr=.04, exposure=EVB); C = S.cycles; C.max_bounces = 6; C.sample_clamp_indirect = 1.5; C.diffuse_bounces = 1; C.glossy_bounces = 2; C.transmission_bounces = 6; C.adaptive_min_samples = 6; C.denoising_prefilter = 'FAST'; C.volume_bounces = 0; C.volume_step_rate = 4 if hasattr(C, 'volume_step_rate') else 1
S.render.threads_mode = 'FIXED' if A.threads else 'AUTO'; S.render.threads = A.threads or 4; print('BUILD', round(time.time()-t0, 1), len(pics), (w, h), flush=True)
def pose(q):
    x, y, z, s = climb.cam(q); cam.location = (x, y, z); cam.data.shift_y = s/PA.OVER if w < h else s/PA.OVER
    if w < h: cam.data.sensor_fit = 'HORIZONTAL'
    H = hour(q)
    for k in HUE: HUE[k].default_value = (*H[k], 1)
    bg.inputs[1].default_value = H['k']; ST.outputs[0].default_value = H['stars']; sun.energy = H['sun']; moon.data.energy = 14000*H['moon']; m2.data.energy = 700*H['moon']*(1-PA.smooth(10.9, 11.6, q))
    a = climb.open(q)*math.radians(PA.TURN); M = Matrix.Rotation(a, 4, 'Z')
    for o, m0 in TURNS: o.matrix_world = M @ m0; o.hide_render = climb.open(q) > .985
    k = climb.steps(q)
    for o, l in STEPS: o.location = l-Vector((0, 0, 3.6*k)); o.hide_render = k > .995
    z_, hh = z, (h/w)*abs(y+1.25)/L['fw']*.5*1.08+abs(s)*abs(y)/L['fw']   # rooms out of sight are left out
    for i, n in NAMES.items():
        hid = bool(T.Z[i]-.7 > z_+hh+3.7 or T.Z[i]+3.1 < z_-hh-3.7 or (q < .38 or q > PA.END-.02) and False)
        if bpy.data.collections[n].hide_render != hid: bpy.data.collections[n].hide_render = bool(hid)
    inside = 2.6 < q < 9.3; oc.hide_render = inside; oc.modifiers[0].time = 1.+q*(.9 if q < 5 else .9); LATE.outputs[0].default_value = 1-PA.smooth(10.6, 11.4, q)*.75
    on = PA.smooth(8.3, 9.3, q)
    for n, b in enumerate(B): b.hide_render = on < .01; b.rotation_euler[2] = 2.55+PA.turn_beam(q)*.55-pi*n; bp[n].inputs[1].links or None
POW = [n for b in B for n in b.data.materials[0].node_tree.nodes if n.type == 'MATH' and n.operation == 'MULTIPLY' and not n.inputs[1].links and abs(n.inputs[1].default_value-.5) < 1e-6]
if A.q: todo = [(f'q{q}', float(q)) for q in A.q.split(',')]
else:
    p, n = [int(v) for v in A.part.split('/')]; ids = [int(v) for v in A.list.split(',')] if A.list else range(p, len(pics), n); todo = [(f'{i:04d}', pics[i]) for i in ids]
os.makedirs(A.out, exist_ok=True)
if A.depth:   # every surface shows 1/distance in red and who it moves with in green (0 building, 1 front wall, 2 steps); what glass shows is far away
    m = bpy.data.materials.new('depth'); m.use_nodes = True; g = G(m); g.n.remove(g.b); d = g.n.new('ShaderNodeCameraData').outputs['View Z Depth']; o = g.n.new('ShaderNodeObjectInfo').outputs['Object Index']; far_ = g.m('GREATER_THAN', o, 8.5); e = g.n.new('ShaderNodeEmission'); g.link(g.comb(g.m('MULTIPLY', g.m('DIVIDE', 1., d), g.m('SUBTRACT', 1., far_)), g.m('MULTIPLY', o, g.m('SUBTRACT', 1., far_)), 0.), e.inputs[0]); g.l.new(e.outputs[0], g.n['Material Output'].inputs[0])
    for o in bpy.data.objects: o.pass_index = 0
    for o, _ in TURNS: o.pass_index = 1
    for o, _ in STEPS: o.pass_index = 2
    CLEAR = [o for o in bpy.data.objects if o.name.startswith('panes') or (o.name.startswith('pane') and any(m_ and not m_.name.startswith('view') for m_ in o.data.materials[:]))]+B
    for o in bpy.data.objects:
        if o.name.startswith('pane') and o not in CLEAR: o.pass_index = 9
    print('CLEAR', len(CLEAR), 'FAR', sum(o.pass_index == 9 for o in bpy.data.objects))
    for v in S.view_layers: v.material_override = m
    bg.inputs[1].default_value = 0; W.node_tree.links.clear(); W.use_nodes = False; W.color = (0, 0, 0); R_ = S.render; R_.resolution_x, R_.resolution_y = (612, 1320) if w < h else (900, 504); C.samples = 1; C.use_adaptive_sampling = False; C.use_denoising = False; C.pixel_filter_type = 'BOX'; C.filter_width = .01; C.max_bounces = 0; C.film_exposure = 1.; R_.image_settings.file_format = 'OPEN_EXR'; R_.image_settings.color_mode = 'RGB'; R_.image_settings.color_depth = "16"; R_.image_settings.exr_codec = "ZIP"
EXT = '.exr' if A.depth else '.png'
todo.sort(key=lambda t: 0) if A.q or A.list else todo.sort(key=lambda t: next(n for n, k in enumerate((16, 8, 4, 2, 1)) if int(t[0]) % k == 0))   # a coarse pass first
for nm, q in todo:
    fn = f'{A.out}/{nm}{EXT}'
    if os.path.exists(fn) and not A.q: continue
    pose(q)
    if A.depth: [setattr(b_, 'hide_render', True) for b_ in CLEAR]
    [setattr(v.inputs[1], 'default_value', .55*max(.001, PA.smooth(8.3, 9.3, q))) for v in POW]; t = time.time(); S.render.filepath = os.path.abspath(fn)[:-4]+'.tmp'+EXT; bpy.ops.render.render(write_still=True); os.replace(S.render.filepath, fn); print('PIC', nm, round(q, 2), round(time.time()-t, 1), flush=True)

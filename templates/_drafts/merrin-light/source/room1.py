"""Hall: where the boat drops you"""
from tower import *
def boot(at, ang, m, sole, h=.3):
    c, s = math.cos(ang), math.sin(ang); L = lambda x, y, z: (at[0]+x*c-y*s, at[1]+x*s+y*c, at[2]+z); Pp = [(0, .055, 0, .075, .045), (0, .055, .04, .075, .045), (0, .01, .1, .058, .048), (0, 0, .16, .05, .046), (0, 0, h, .06, .056)]
    n = 24; V = []; ts = np.linspace(0, len(Pp)-1, 22)
    for t in ts:
        i = min(int(t), len(Pp)-2); f = t-i; f = f*f*(3-2*f); a, b = Pp[i], Pp[i+1]; q = [a[k]+(b[k]-a[k])*f for k in range(5)]
        for k in range(n): u = k/n*tau; toe = 1+.5*max(0, math.sin(u))*max(0, 1-t/1.6); V.append(L(q[4]*math.cos(u), -(q[1]+q[3]*math.sin(u)*toe)+.03, q[2]+.02))
    F = [(i*n+k, i*n+(k+1) % n, (i+1)*n+(k+1) % n, (i+1)*n+k) for i in range(21) for k in range(n)]+[tuple(range(n))]; o = add('boot', V, F, m, 60); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .006
    box('sole', (.095, .27, .025), sole, L(0, -.05, 0), (0, 0, ang), .02, 3)
def coat(a, z, m, R, w=.5, h=.95, seed=1):
    """an oilskin on its peg: cut as one flat cloth with sleeves, then left to hang and fold under its own weight"""
    A = math.radians(a); c0 = Vector((math.cos(A), math.sin(A), 0)); side = Vector((-math.sin(A), math.cos(A), 0)); res = .022; nu, nv = int(1.15/res), int(h/res); rs = np.random.RandomState(seed); idx = {}; V = []; F = []; pin = []
    def inside(x, v):   # half width of body, then sleeves falling from the shoulder
        ax = abs(x); body = ax < .13+.16*min(1, v/.10)**.7+.10*v/h; sl = v < .74 and v > .05 and .245+.10*v < ax < .245+.10*v+.17-.05*v; arm = ax < .43 and .03+.42*max(0, ax-.13) < v < .22; return body and v > .28*max(0, ax-.05) or sl or arm
    for layer in (0, 1):   # front and back panels
        for j in range(nv+1):
            for i in range(nu+1):
                x = (i/nu-.5)*1.15; v = j/nv*h
                if not inside(x, v): continue
                full = .055+.05*min(1, v*3); bow = math.sqrt(max(0, 1-(min(abs(x), .33)/.36)**2)); d = .035+(full*bow*2 if layer == 0 else 0)+.012*math.sin(x*31+seed+layer)*min(1, v*4)
                p = c0*(R-d)+side*(x*.80); idx[layer, j, i] = len(V); V.append((p.x, p.y, z-v)); 
                if v < .05 and abs(x) < .12: pin.append(len(V)-1)
        for j in range(nv):
            for i in range(nu):
                q = [(layer, j, i), (layer, j, i+1), (layer, j+1, i+1), (layer, j+1, i)]
                if all(k in idx for k in q): F.append([idx[k] for k in q])
    edge = {}
    for f in F:
        for k in range(4): e = tuple(sorted((f[k], f[(k+1) % 4]))); edge[e] = edge.get(e, 0)+1
    inv = {n: k for k, n in idx.items()}
    for (p, q), n in edge.items():   # sew front to back round the outline, except at the hem
        if n != 1: continue
        kp, kq = inv[p], inv[q]
        if kp[0] == 0 and (1, *kp[1:]) in idx and (1, *kq[1:]) in idx and kp[1] < nv: F.append([p, q, idx[1, *kq[1:]], idx[1, *kp[1:]]])
    o = add('coat', V, F, m, 0); o.data.shade_smooth(); vg = o.vertex_groups.new(name='pin'); vg.add(pin, 1, 'ADD')
    wall = ring('hold', R-.012, R+.05, -.2, 2.4, a-14, a+14, None); wall.modifiers.new('col', 'COLLISION'); wall.collision.thickness_outer = .008; wall.collision.cloth_friction = 8
    q = o.modifiers.new('c', 'CLOTH'); s = q.settings; s.quality = 7; s.mass = .35; s.tension_stiffness = 22; s.compression_stiffness = 12; s.shear_stiffness = 9; s.bending_stiffness = 1.2; s.air_damping = 2.5; s.vertex_group_mass = 'pin'; q.collision_settings.use_self_collision = True; q.collision_settings.self_distance_min = .006; q.collision_settings.distance_min = .006; q.point_cache.frame_end = 40
    for f in range(1, 41): S.frame_set(f)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; S.frame_set(1); bpy.data.objects.remove(wall); me.shade_smooth(); t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = .005; subsurf(o, 1)
    B = R-.05; brass = BRASS()   # placket and buttons, a turned-down collar, the loop
    tube('collar', [P(B+.02, a-2.6, z-.012), P(B-.045, a-1.9, z-.03), P(B-.075, a, z-.055), P(B-.045, a+1.9, z-.03), P(B+.02, a+2.6, z-.012)], .017, m)
def build():
    i = 1; R = RI[i]; room('hall', Z[i]); oak = wood('#a87a48', '#6b4726', axis=1); oakx = wood('#a87a48', '#6b4726', .4, 0)
    storey(i, rubble('#ece6d8', '#54727d', Z[i]+1.12), flags('#8d938f', '#4a4d4c'), plaster('#efe8d8', .9, .05), beams=wood('#8a6540', '#543820', axis=1), tread=wood('#a87a48', '#6b4726', axis=1), hole_dn=False)
    # curved bench with room for boots under it
    ring('bench', R-.44, R-.005, .43, .475, 118, 192, oakx, .01, 2)
    for a in (120, 137, 155, 173, 190): ring('brk', R-.4, R, 0, .43, a-.6, a+.6, oakx, .005, 1)
    ring('peg', R-.03, R, 1.72, 1.83, 116, 192, oakx, .006, 2); yel = oilskin('#d39a26'); nav = oilskin('#27404f'); yelb = paint('#d99a1c', .28, .3); navb = paint('#22384a', .4, .15); olive = paint('#6d7350', .45); br = BRASS()
    for a in range(120, 192, 9): q = P(R-.03, a, 1.77); d = P(R-.1, a, 1.79); tube('hook', [q, d, P(R-.105, a, 1.82)], .008, br, n=10)
    coat(129, 1.78, yel, R, seed=2); coat(147, 1.78, yel, R, .52, 1.02, seed=5); coat(165, 1.78, nav, R, .48, .9, seed=9)
    for a, m in ((125, olive), (128.5, olive), (142, navb), (145.5, navb), (161, yelb), (164.2, yelb), (179, olive), (182.5, olive)): q = P(R-.24, a, 0); boot((q[0], q[1], 0), math.radians(a)-pi/2, m, paint('#2a2622', .7))
    for a, m, r in ((184, cloth('#b5502f', sheen=.5), 0), (178, cloth('#e2d6bd', sheen=.5), .5)): cushion('cush', .4, .4, .12, m, P(R-.13, a, .5), (1.35, 0, math.radians(a)-pi/2), 1.1, 18, int(a))
    # door out to the landing, a stable door with the top half open would let in weather: keep it shut
    am = 68; ring('doorway', R-.012, R+.03, 0, 2.18, 58.5, 80.5, oakx, .006, 2); ring('door', R-.05, R-.01, .01, 2.1, 60, 79, boards('#274a55', .14, .35), .004, 1)
    for z in (.35, 1.75): ring('strap', R-.062, R-.045, z, z+.05, 60.5, 74, IRON(), .003, 1)
    q = P(R-.075, 76.6, 1.02); lathe('dk', [(0, 0), (.012, 0), (.012, .03), (.032, .04), (.034, .06), (0, .072)], br, q, 24, (0, -pi/2, math.radians(76.6)))
    # stove-dried logs, rope, basket, buoy, a trunk
    q = P(R-.45, 100, 0); wk = wood('#b08a55', '#6f4f2a', .8); lathe('basket', [(.2, 0), (.27, .06), (.3, .34), (.31, .36), (.285, .36), (.25, .06), (0, .03)], wk, q, 48)
    for k in range(9): tube('ring', [(q[0]+(.235+.0075*k)*math.cos(t), q[1]+(.235+.0075*k)*math.sin(t), .04+k*.035) for t in np.linspace(0, tau, 24, endpoint=False)], .013, wk, closed=True, n=8)
    rnd = random.Random(2)
    for k in range(11): x, y = rnd.uniform(-.13, .13), rnd.uniform(-.13, .13); cyl('log', rnd.uniform(.035, .055), .46, wood('#8a6a48', '#4e3722', .85, 2), (q[0]+x, q[1]+y, .06+rnd.uniform(0, .08)), (rnd.uniform(-.25, .25), rnd.uniform(-.25, .25), k), 14)
    rope = cloth('#c9b083', 60, .2); rx, ry = -.05, .35; pts = []
    for l in range(5):
        for t in np.linspace(0, tau, 30, endpoint=False): r = .27-.012*l+.006*math.sin(t*3+l); pts.append((rx+r*math.cos(t), ry+r*math.sin(t), .022+l*.04+.04*t/tau))
    tube('rope', pts+[(rx+.36, ry-.1, .16), (rx+.5, ry-.28, .022), (rx+.82, ry-.3, .022), (rx+1.05, ry-.12, .022)], .02, rope, n=12)
    lathe('mat', [(0, 0), (.62, 0), (.63, .008), (.62, .018), (0, .018)], rug('#b39a6b', '#a3895a', '#6f5b3a'), (-.95, .1, 0), 64)
    # hanging storm lantern
    lx, ly = -.5, .55; tube('chain', [(lx, ly, 3.), (lx, ly, 2.42)], .005, IRON(), smooth_path=False, n=8); lathe('ltop', [(.0, .3), (.03, .29), (.05, .25), (.1, .21), (.105, .2), (0, .2)], IRON(), (lx, ly, 2.08), 32); lathe('lbase', [(0, 0), (.1, 0), (.105, .02), (.08, .045), (0, .045)], IRON(), (lx, ly, 2.08), 32); lathe('lglass', [(.07, .045), (.085, .1), (.08, .17), (.065, .2)], pane(), (lx, ly, 2.08), 32)
    for k in range(4): tube('lb', [(lx+.095*math.cos(k*pi/2+.4), ly+.095*math.sin(k*pi/2+.4), z) for z in (2.1, 2.29)], .005, IRON(), smooth_path=False, n=8)
    lathe('lbulb', [(0, 0), (.02, .02), (.022, .05), (0, .09)], glow('#ffcf8c', 40), (lx, ly, 2.13), 20); point('lant', (lx, ly, 2.19), 60, '#ffbe78', .04)
    # an old net float in the window
    q = P(R+.12, 105, SILL+.03); lathe('float', [(0, 0), (.06, .012), (.105, .06), (.115, .115), (.1, .17), (.055, .213), (0, .225)], glass(.02, '#8fc3b4'), q, 40)

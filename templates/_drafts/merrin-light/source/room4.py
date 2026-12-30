"""Library"""
from tower import *
def build():
    i = 4; R = RI[i]; room('library', Z[i]); OCH = '#a8682a'; brass = BRASS(); iron = IRON(); jo = paint('#8a5e2e', .4); oak = wood('#8f5f34', '#55351b', axis=1)
    storey(i, plaster('#c9994f', .8, .1, .004), planks('#8a5a34', '#5a371d', .14, .36, .0), plaster('#dcc08a', .85, .08), beams=wood('#6b4526', '#3d2513', axis=1), tread=oak, sash='#8a5e2e'); flight_below(i, oak); balustrade(R)
    # curved bookcase, floor to ceiling, from the left wall to the first window
    r0 = R-.3; a0, a1 = 153.6, 203.; rnd = random.Random(11); pal = ['#7c2f22', '#23404a', '#c9a35a', '#3c4a34', '#d8c9a8', '#8d5a3a', '#1f2a3a', '#a84a2c', '#5b6a68', '#e0d6bd', '#4a2420']
    for blk in ((103.5, 133.4), (a0, a1)):
        b0, b1 = blk; lev = [.06, .44, .80, 1.13, 1.46, 1.79, 2.12, 2.45]
        ring('bk', R-.03, R-.01, 0, 2.6, b0, b1, jo, 0, 2); ring('kick', r0+.03, R, 0, .06, b0, b1, jo); ring('corn', r0-.04, R, 2.6, 2.68, b0-.6, b1+.6, jo, .012, 2)
        n = max(1, round((b1-b0)/16)); 
        for k in range(n+1): a = b0+(b1-b0)*k/n; ring('up', r0, R, 0, 2.6, a-.45, a+.45, jo, .004, .9)
        for z in lev: ring('sh', r0+.01, R, z-.026, z, b0, b1, jo, .003, 2)
        for zi in range(len(lev)):
            z = lev[zi]; hh = (lev[zi+1] if zi+1 < len(lev) else 2.6)-z-.03
            for k in range(n):
                a = b0+(b1-b0)*k/n+.7; e = b0+(b1-b0)*(k+1)/n-.7
                if rnd.random() < .12: e2 = a+(e-a)*.45; obj_on_shelf(P(R-.17, a+(e-a)*.75, z), rnd, brass); e = e2
                while a < e-.4:
                    w = rnd.uniform(.016, .042); da = math.degrees(w/(R-.2)); h = min(hh-.01, rnd.uniform(.62, .97)*hh); d = rnd.uniform(.15, .21); q = P(R-.05-d/2, a+da/2, z); box('book', (w*.94, d, h), paint(rnd.choice(pal), .65), q, (0, 0 if rnd.random() < .93 else .1, math.radians(a+da/2)-pi/2), .003, 1); a += da
    # cast-iron stove on a slate hearth
    sx, sy = -.05, 1.75; box('hearth', (1.15, .95, .05), flags('#3f4548', '#202223', 1.2), (sx, sy, 0), bevel=.01); lathe('pipe', [(.065, 0), (.065, 2.3)], iron, (sx, sy+.05, .8), 32); lathe('col', [(.09, 0), (.09, .04), (.066, .06)], iron, (sx, sy+.05, .8), 32); lathe('col2', [(.066, 0), (.1, .02), (.1, .04), (.066, .06)], iron, (sx, sy+.05, 2.9), 32)
    for x in (-.23, .23):
        for y in (-.15, .15): tube('leg', [(sx+x, sy+y, .2), (sx+x*1.15, sy+y*1.2, .1), (sx+x*1.12, sy+y*1.15, .05)], [.028]*9+[.018]*10, iron)
    box('body', (.58, .42, .52), iron, (sx, sy, .2), bevel=.03, seg=4); box('top', (.64, .48, .035), iron, (sx, sy, .71), bevel=.014, seg=3); box('lip', (.6, .1, .03), iron, (sx, sy-.24, .21), bevel=.01)
    for x in (-.145, .145): box('dfr', (.27, .03, .4), iron, (sx+x, sy-.215, .26), bevel=.012)
    fire = bpy.data.materials.new('fire'); fire.use_nodes = True; g = G(fire); X, Y, Zz = g.xyz(g.pos()); q = g.comb(g.m('MULTIPLY', X, 11.), 0., g.m('MULTIPLY', Zz, 3.6)); f = g.m('SUBTRACT', g.noise(q, 1., 4, .6, 1.4), g.m('MULTIPLY', g.m('SUBTRACT', Zz, Z[4]+.34), 1.25)); e = g.n.new('ShaderNodeEmission'); g.link(g.mix(g.rng(f, .3, .62), g.mix(g.rng(f, .18, .4), (.05, .004, .0), (1., .13, .01)), (1., .55, .12)), e.inputs[0]); g.link(g.m('MULTIPLY_ADD', g.rng(f, .2, .6), 9., .25), e.inputs[1]); g.l.new(e.outputs[0], g.n['Material Output'].inputs[0])
    for x in (-.145, .145): box('fw', (.2, .012, .28), fire, (sx+x, sy-.226, .33), bevel=.0)
    for x in (-.145, .145):
        for z in (.42, .51): box('bar', (.2, .016, .008), iron, (sx+x, sy-.236, z), bevel=.002)
    cyl('kn', .012, .05, brass, (sx-.01, sy-.225, .47), (pi/2, 0, 0)); area('fireglow', (sx, sy-.3, .45), (sx, -1.5, .15), (.5, .28), 13, '#ff8238'); k = lathe('kett', [(0, 0), (.1, 0), (.12, .03), (.115, .09), (.06, .15), (0, .165)], iron, (sx-.12, sy-.02, .745), 40)
    # leather club chair turned to the fire, footstool, blanket
    club((-.95, .2), math.radians(-28), leather('#7a3f1d'), oak); lea = leather('#7a3f1d')
    cushion('foot', .5, .4, .2, lea, (.05, -.38, .16), (0, 0, -.5), 1., 18, 4, .006)
    for x, y in ((-.17, -.12), (.17, -.12), (-.17, .12), (.17, .12)): c, s_ = math.cos(-.5), math.sin(-.5); cyl('fl', .016, .18, oak, (.05+x*c-y*s_, -.38+x*s_+y*c, 0), n=16)
    lathe('rug', [(0, 0), (1.3, 0), (1.305, .008), (1.3, .016), (0, .016)], rug('#7a2b1f', '#c08a45', '#23343c'), (-.45, .25, 0), 96)
    # side table with a reading lamp
    tx, ty = -1.72, .05; cyl('tt', .23, .03, oak, (tx, ty, .53), n=48, bev=.008); lathe('ts', [(.14, 0), (.13, .02), (.025, .05), (.02, .45), (.06, .53)], oak, (tx, ty, 0), 32); lathe('lb', [(0, 0), (.075, 0), (.08, .015), (.03, .03), (.05, .1), (.06, .17), (.03, .26), (.012, .29), (.012, .4), (0, .4)], paint('#23404a', .2, .7), (tx, ty, .56), 40)
    lathe('ls', [(.19, 0), (.115, .23)], shade('#f0d9ae'), (tx, ty, .90), 64); lathe('bulb', [(0, 0), (.03, .03), (.02, .07), (0, .08)], glow('#ffd9a0', 30), (tx, ty, .97), 20); point('read', (tx, ty, 1.03), 42, '#ffc68c', .04); box('bk1', (.2, .15, .03), paint('#23404a', .6), (tx+.1, ty-.1, .56), (0, 0, .5), .004); box('bk2', (.18, .13, .026), paint('#a84a2c', .6), (tx+.1, ty-.1, .59), (0, 0, .2), .004)
    # brass telescope on a tripod at the window
    qx, qy = P(R-.75, 93)[:2]; qx += .55; qy -= .35; c = (qx, qy, 1.28)
    for k in range(3): t = k*tau/3+.3; tube('tri', [(qx, qy, 1.2), (qx+.36*math.cos(t), qy+.36*math.sin(t), 0)], [.016, .011], oak, smooth_path=False)
    dr = Vector((-.45, .85, .14)).normalized(); 
    for t0, t1, r in ((-.42, -.1, .026), (-.12, .2, .033), (.18, .52, .041), (.5, .56, .047), (-.45, -.41, .031)): a_ = Vector(c)+dr*t0; b_ = Vector(c)+dr*t1; tube('tel', [a_[:], b_[:]], r, brass if r != .033 else leather('#4a2412'), smooth_path=False, n=36)
    cyl('hub', .03, .1, brass, (qx, qy, 1.18), n=24)
    # a small painting between window and stair, log pile
    rnd = random.Random(5)
    for r_ in range(4):
        for k in range(5-(r_ % 2)): cyl('log', .055, .3, wood('#8a6a48', '#4e3722', .85, 2), (.72+k*.115+(.057 if r_ % 2 else 0), 2.1-.12*k, .055+r_*.1), (pi/2, 0, .45+rnd.uniform(-.05, .05)), 16)
def obj_on_shelf(q, rnd, brass):
    k = rnd.randint(0, 2)
    if k == 0: lathe('vase', [(0, 0), (.035, 0), (.06, .06), (.03, .13), (.04, .17), (.034, .17), (.02, .13), (0, .1)], paint('#dcd2ba', .3, .4), q, 32)
    elif k == 1: lathe('glob', [(0, 0), (.04, 0), (.04, .012), (.008, .02), (.008, .045), (.05, .07), (.066, .11), (.05, .155), (0, .175)], paint('#50707c', .3, .4), q, 32)
    else: lathe('tin', [(0, 0), (.045, 0), (.045, .09), (.047, .1), (.02, .115), (0, .12)], brass, q, 32)
def club(at, ang, m, leg):
    """a deep leather armchair; ang 0 faces +x"""
    c, s = math.cos(ang), math.sin(ang); W = lambda x, y, z: (at[0]+x*c-y*s, at[1]+x*s+y*c, z); r = (0, 0, ang)
    box('base', (.74, .8, .2), m, W(0, 0, .13), r, .05, 5); cushion('seat', .62, .56, .2, m, W(.06, 0, .3), r, 1., 24, 2, .006)
    for sg in (-1, 1):
        b = box('arm', (.76, .17, .4), m, W(0, sg*.36, .16), r, .075, 7); cyl('roll', .1, .74, m, W(-.37, sg*.375, .55), (0, pi/2, ang), 32, bev=.03)
    q = cushion('back', .62, .66, .22, m, W(-.24, 0, .42), (0, -1.28, ang), 1., 24, 6, .006); o = box('bk', (.2, .84, .66), m, W(-.36, 0, .16), (0, -.12, ang), .09, 7)
    for x in (-.3, .3):
        for y in (-.33, .33): cyl('lg', .024, .14, leg, W(x, y, 0), n=16, r2=.03)

"""Bathroom"""
from tower import *
def build():
    i = 3; R = RI[i]; room('bath', Z[i]); brass = BRASS(); white = paint('#f4f0e6', .12, 1.); oak = wood('#b98a55', '#7f5730', axis=0)
    storey(i, tiles('#86a898', .125, Z[i], 1.5, '#ecd9c6', vary=.22, grout='#cfd4c8'), tiles('#e9e3d5', .2, wall=False, vary=.08, grout='#a9a294'), plaster('#efe4d6', .9, .05), tread=wood('#b98a55', '#7f5730', axis=1)); flight_below(i, wood('#b98a55', '#7f5730')); balustrade(R)
    rail('cap', 3, R-.025, R, 1.5, 1.535, tiles('#5f8577', .2, vary=.1), .006)
    # roll-top bath
    bx, by = -.62, .55; L, W, Hh = 1.72, .78, .6; n = 72; V = []
    def oval(t, l, w): c, s = math.cos(t), math.sin(t); k = 2.35; q = (abs(c)**k+abs(s)**k)**(-1/k); return q*c*l/2, q*s*w/2
    prof = [(0, .10, .0), (.55, .10, .0), (.74, .13, .01), (.86, .25, .02), (.95, .45, .03), (.985, .57, .05), (1.02, .595, .055), (1.05, .60, .055), (1.055, .588, .055), (1.03, .575, .055)]; inn = [(.965, .575, .05), (.93, .45, .03), (.83, .25, .02), (.70, .165, .01), (.5, .145, 0), (0, .14, 0)]
    rise = lambda t, z: z+(.13*max(0, -math.cos(t))**2.2)*max(0, (z-.2)/.4)
    def shell_(pr, m, nm):
        V = [(lambda q: (bx+q[0], by+q[1], rise(t, z)))(oval(t, L*r, W*(1-(1-r)*1.0))) for r, z, _ in pr for t in np.arange(n)/n*tau]; F = [(a*n+c, a*n+(c+1) % n, (a+1)*n+(c+1) % n, (a+1)*n+c) for a in range(len(pr)-1) for c in range(n)]; o = add(nm, V, F, m, 0); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bm.to_mesh(o.data); bm.free(); o.data.shade_smooth(); return subsurf(o, 2)
    shell_(prof[:7], paint('#8c2f27', .22, .7), 'tubout'); shell_(prof[5:]+inn, white, 'tubin')
    V = [(lambda q: (bx+q[0], by+q[1], .47))(oval(t, L*.95, W*.93)) for t in np.arange(n)/n*tau]; w = add('water', V, [tuple(range(n))], glass(.0, '#cfe9e2', 1.33), 0)
    for sx in (-1, 1):
        for sy in (-1, 1): x, y = bx+sx*.55, by+sy*.22; tube('claw', [(x, y, .16), (x+sx*.05, y+sy*.05, .11), (x+sx*.04, y+sy*.05, .05), (x+sx*.07, y+sy*.07, .02)], [.03]*10+[.022]*12+[.03]*6, brass)
    # floor-standing taps
    tx, ty = bx+.36, by+.5
    for d in (-.08, .08): tube('pipe', [(tx+d, ty, 0), (tx+d, ty, .82)], .012, brass, smooth_path=False); cyl('fl', .03, .012, brass, (tx+d, ty, 0)); lathe('hd', [(0, 0), (.02, 0), (.022, .02), (.01, .03), (.01, .045), (0, .05)], brass, (tx+d, ty, .84), 24); tube('x1', [(tx+d-.035, ty, .895), (tx+d+.035, ty, .895)], .006, brass, smooth_path=False); tube('x2', [(tx+d, ty-.035, .895), (tx+d, ty+.035, .895)], .006, brass, smooth_path=False)
    tube('bar', [(tx-.08, ty, .84), (tx+.08, ty, .84)], .016, brass, smooth_path=False); tube('spout', [(tx, ty, .84), (tx, ty-.02, 1.0), (tx, ty-.12, 1.04), (tx, ty-.2, .98), (tx, ty-.21, .93)], .014, brass)
    # board across the bath
    box('tray', (.17, .92, .022), oak, (bx-.12, by, .615), (0, 0, .02), .005); cyl('candle', .035, .09, paint('#efe5d0', .5), (bx-.12, by+.18, .637), bev=.004); lathe('flame', [(0, 0), (.007, .009), (.006, .022), (0, .042)], glow('#ffb45e', 60), (bx-.12, by+.18, .732), 16); point('cf', (bx-.12, by+.18, .77), 3, '#ff9a48', .012); box('soap', (.08, .055, .024), paint('#e4c9a2', .4), (bx-.12, by-.05, .637), (0, 0, .3), .01, 4)
    lathe('tumb', [(0, 0), (.03, 0), (.034, .09), (.032, .09), (.028, .006), (0, .005)], glass(), (bx-.12, by-.28, .637), 32); lathe('wh', [(0, .008), (.027, .008), (.029, .035), (0, .035)], glass(0, '#c97a2a', 1.33), (bx-.12, by-.28, .637), 32)
    # stool with folded towels, one towel over the edge of the bath
    sx, sy = .72, -.15; cyl('stool', .19, .035, oak, (sx, sy, .44), n=48, bev=.01)
    for k in range(3): t = k*tau/3+.4; tube('leg', [(sx+.11*math.cos(t), sy+.11*math.sin(t), .45), (sx+.18*math.cos(t), sy+.18*math.sin(t), 0)], [.018, .013], oak, smooth_path=False)
    tw = cloth('#efe6d4', 90, .5); tr = cloth('#c65a3a', 90, .5)
    for k, m in enumerate((tw, tw, tr)): box('fold', (.27-.01*k, .22, .055), m, (sx, sy, .475+k*.057), (0, 0, .15+.05*k), .026, 5)
    # basin on a curved oak washstand
    ring('wtop', R-.52, R, .8, .84, 128, 176, oak, .008, 2); ring('wsh', R-.46, R-.02, .25, .28, 129, 175, oak, .006, 2)
    for a in (129.5, 174.5): 
        for r in (R-.48, R-.06): q = P(r, a); box('wl', (.045, .045, .8), oak, q, (0, 0, math.radians(a)), .006)
    q = P(R-.28, 152, .84); lathe('basin', [(0, 0), (.09, 0), (.16, .04), (.21, .12), (.215, .135), (.205, .135), (.15, .05), (0, .02)], white, q, 64); tube('btap', [P(R-.04, 152, 1.0), P(R-.16, 152, 1.04), P(R-.2, 152, 1.02)], .013, brass)
    for a, h, m in ((139, .16, glass(.0, '#a5673a')), (142.5, .12, white), (165, .2, glass(.02, '#d7e4da'))): lathe('bott', [(0, 0), (.032, 0), (.034, .008), (.034, h*.65), (.012, h*.78), (.012, h), (0, h)], m, P(R-.2, a, .84), 32)
    for a in (136, 146, 157): box('ft', (.24, .3, .07), tw, P(R-.25, a, .28), (0, 0, math.radians(a)-pi/2), .03, 5)
    # round mirror
    am = 126; q = P(R-.05, am, 1.95); 
    ro = (0, -pi/2, math.radians(am)); lathe('mframe', [(.27, 0), (.285, .01), (.285, .028), (.27, .035), (.262, .03)], brass, q, 72, ro); lathe('mir', [(0, .036), (.262, .036)], metal('#f2f2f0', .02, 0.), q, 64, ro)
    # globe lights either side
    for a in (119, 133): lathe('arm', [(0, 0), (.035, 0), (.035, .015), (0, .02)], brass, P(R-.005, a, 1.95), 24, (0, -pi/2, math.radians(a))); tube('ar', [P(R, a, 1.95), P(R-.09, a, 1.95), P(R-.11, a, 1.99)], .008, brass); lathe('globe', [(0, 0), (.04, .01), (.066, .05), (.07, .075), (.055, .12), (.02, .143), (0, .145)], glow('#ffdcae', 14), P(R-.11, a, 1.99), 32); point('gl', P(R-.22, a, 2.06), 14, '#ffcf98', .07)
    # bath mat, plant in the window
    m = cushion('mat', .85, .5, .03, cloth('#e6dac2', 60, .6), (-.35, -.28, 0), (0, 0, .06), .6, 24, 5, .004); fern(P(R+.12, 102, SILL+.03), .30, 3)
def fern(at, s, seed, n=26, pot='#b4633f'):
    rnd = random.Random(seed); lathe('pot', [(0, 0), (.055, 0), (.075, .1), (.082, .1), (.082, .125), (.07, .125), (.066, .1), (0, .1)], paint(pot, .7), at, 36); m = paint('#4a6b3a', .5); V = []; F = []
    for k in range(n):
        t = rnd.random()*tau; l = s*rnd.uniform(.6, 1.1); up = rnd.uniform(.5, 1.1); dx, dy = math.cos(t), math.sin(t)
        for j in range(16):
            u = j/15; x = l*u*(1.1-up*.45); z = .11+l*(up*u-u*u*.75); w = .05*s/.3*(math.sin(pi*min(1, u*1.02+.03))**.8)
            for sg in (-1, 1): b = len(V); V += [(at[0]+dx*x, at[1]+dy*x, at[2]+z), (at[0]+dx*(x+.012)-dy*sg*w, at[1]+dy*(x+.012)+dx*sg*w, at[2]+z-.012), (at[0]+dx*(x+.02), at[1]+dy*(x+.02), at[2]+z+.001)]; F.append((b, b+1, b+2))
    add('fern', V, F, m, 0)

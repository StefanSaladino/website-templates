"""Kitchen"""
from tower import *
def build():
    i = 2; R = RI[i]; room('kitchen', Z[i]); GREEN = '#24483a'
    storey(i, plaster('#e9dfc8', .85, .08, .006), planks('#c39a66', '#94693d'), plaster('#efe8d8', .9, .05), beams=wood('#9a7047', '#5f3f22', axis=1), tread=wood('#b98a55', '#7f5730', axis=1)); flight_below(i, wood('#b98a55', '#7f5730')); balustrade(R)
    gp = paint(GREEN, .38); top = wood('#a8743f', '#6b4322', .3, 0, .3); brass = BRASS(); cop = COPPER(); chalk = paint('#efe7d6', .3, .4)
    # curved run of cupboards under the windows
    r1 = R-.62
    ring('plinth', r1+.07, R, 0, .1, 66, 200, paint('#1b2a24', .6)); ring('carcase', r1, R, .1, .86, 66, 200, gp, .004); ring('worktop', r1-.035, R+.01, .86, .905, 65.5, 200.5, top, .007, 2)
    a = 67.
    for k, w in enumerate((13, 13, 13, 0, 13, 13, 13, 13)):
        if not w: a += 24; continue
        for z0, z1 in (((.13, .62), (.65, .83)) if k % 3 != 1 else ((.13, .36), (.39, .61), (.64, .83))):
            ring('door', r1-.022, r1+.002, z0, z1, a+.4, a+w-.4, gp, .004, 2); ring('panel', r1-.026, r1-.02, z0+.05, z1-.05, a+1.6, a+w-1.6, paint('#1f4034', .42), .002, 2) if z1-z0 > .3 else None
            am = a+w/2; q = P(r1-.045, am, (z1-.07) if z1-z0 > .3 else (z0+z1)/2); lathe('knob', [(0, 0), (.007, .0), (.007, .014), (.016, .02), (.017, .03), (0, .036)], brass, q, 20, (0, -pi/2, math.radians(am)))
        a += w
    # range cooker, cream enamel, set into the run
    am = 118; A = math.radians(am); rr = R-.5; o = [box('range', (1.02, .62, .86), chalk, P(rr, am, .06), (0, 0, A-pi/2), .03, 4)]
    def loc(x, y, z): return (rr*math.cos(A)+x*math.sin(A)*1+y*math.cos(A), rr*math.sin(A)-x*math.cos(A)+y*math.sin(A), z)
    rot = (0, 0, A-pi/2)
    for x, z, w, h in ((-.25, .14, .42, .3), (.25, .14, .42, .3), (-.25, .49, .42, .3), (.25, .49, .42, .3)): box('oven', (w, .03, h), chalk, loc(x, -.318, z), rot, .012, 3); box('hinge', (.09, .02, .022), metal('#c9ccce', .2), loc(x+(.12 if x < 0 else -.12), -.345, z+h*.8), rot, .004)
    tube('towelrail', [loc(-.5, -.385, .865), loc(.5, -.385, .865)], .012, metal('#c9ccce', .18), smooth_path=False)
    for x in (-.5, .5): tube('post', [loc(x, -.385, .865), loc(x, -.3, .865)], .008, metal('#c9ccce', .18), smooth_path=False)
    box('hot', (1.0, .6, .035), metal('#1d1e1f', .4), loc(0, 0, .915), rot, .01)
    for x in (-.25, .25): cyl('lid', .19, .035, metal('#c9ccce', .16), loc(x, -.02, .95), n=48, bev=.012)
    # kettle and pan on it
    k = loc(-.25, -.02, .985); lathe('kettle', [(0, 0), (.1, 0), (.115, .015), (.118, .05), (.1, .11), (.05, .15), (.045, .16), (0, .165)], cop, k); lathe('kn', [(0, 0), (.012, 0), (.016, .015), (0, .03)], IRON(), (k[0], k[1], k[2]+.165)); tube('kh', [(k[0]-.1, k[1], k[2]+.1), (k[0]-.09, k[1], k[2]+.21), (k[0], k[1], k[2]+.25), (k[0]+.09, k[1], k[2]+.21), (k[0]+.1, k[1], k[2]+.1)], .008, IRON()); tube('sp', [(k[0]+.09, k[1]-.02, k[2]+.05), (k[0]+.15, k[1]-.03, k[2]+.09), (k[0]+.175, k[1]-.035, k[2]+.15)], [.018]*18+[.012], cop)
    # rail of copper pans between the windows, following the wall
    zr = 1.98; tube('rail', [P(R-.09, a, zr) for a in range(101, 128, 3)], .009, brass)
    for a, r in ((103, .085), (108, .105), (113.5, .125), (119.5, .14), (125.5, .11)):
        A2 = math.radians(a); q = P(R-.1, a, zr-.3-r); lathe('pan', [(0, 0), (r*.92, 0), (r, .012), (r, .085), (r+.006, .09), (r-.004, .09), (r-.008, .014), (0, .008)], cop, (q[0], q[1], q[2]), 48, (0, -pi/2, A2)); tube('ph', [P(R-.13, a, q[2]+r), P(R-.115, a, zr-.02)], .009, IRON(), smooth_path=False)
    # shelf of plates and jars to the left
    for z in (1.42, 1.78):
        ring('shelf', R-.24, R, z, z+.03, 150, 197, top, .005, 2)
    rnd = random.Random(4); wh = paint('#efeae0', .2, .6); bl = paint('#50707c', .22, .6); och = paint('#c98d3c', .25, .5)
    for z, s in ((1.45, 1), (1.81, 2)):
        a = 152
        while a < 195:
            t = rnd.choice(['stack', 'jar', 'cup', 'jug', 'bowl']); m = rnd.choice([wh, wh, wh, bl, och]); q = P(R-.13, a, z)
            if t == 'stack':
                for j in range(rnd.randint(3, 6)): lathe('pl', [(0, 0), (.05, 0), (.085, .012), (.083, .015), (.05, .005), (0, .004)], m, (q[0], q[1], z+j*.012), 40)
                a += 4.
            elif t == 'jar': lathe('jar', [(0, 0), (.045, 0), (.05, .008), (.05, .12), (.04, .135), (.043, .14), (.043, .16), (0, .165)], m, q, 32); a += 2.6
            elif t == 'cup': lathe('cup', [(0, 0), (.025, 0), (.038, .02), (.042, .075), (.038, .075), (.034, .022), (0, .01)], m, q, 32); a += 2.2
            elif t == 'jug': lathe('jug', [(0, 0), (.04, 0), (.06, .04), (.058, .09), (.036, .15), (.045, .19), (.041, .19), (.032, .15), (0, .12)], m, q, 32); tube('jh', [P(R-.13, a+1.1, z+.16), P(R-.13, a+1.9, z+.13), P(R-.13, a+1.2, z+.05)], .007, m); a += 3.4
            else: lathe('bowl', [(0, 0), (.03, 0), (.075, .05), (.085, .085), (.08, .085), (.07, .05), (0, .012)], m, q, 40); a += 3.6
    # sink and tap under the back window
    am = 90; q = P(R-.33, am, .84); ring('sink', R-.53, R-.14, .72, .915, 83, 97, wh, .015, 2); ring('basin', R-.49, R-.18, .9, .917, 84.2, 95.8, paint('#b9b6ae', .2), 0, 2); tube('tap', [P(R-.09, 90, .9), P(R-.09, 90, 1.16), P(R-.16, 90, 1.24), P(R-.27, 90, 1.2), P(R-.28, 90, 1.14)], .013, brass)
    # board, loaf, lemons, herbs
    q = P(R-.32, 74, .905); box('board', (.36, .22, .022), wood('#c99a62', '#93663a'), q, (0, 0, .3), .006); lf = cushion('loaf', .27, .13, .11, wood('#a8652c', '#6d3a14', .8), (q[0], q[1], .925), (0, 0, .4), 1.2, 14, 3, .004)
    b = P(R-.3, 150, .905); lathe('bowl', [(0, 0), (.05, 0), (.13, .055), (.16, .1), (.155, .1), (.12, .06), (0, .015)], bl, b, 48)
    for x, y, z in ((-.05, .02, .05), (.05, .03, .05), (0, -.05, .05), (.01, .02, .11)): e = lathe('lemon', [(0, -.045), (.012, -.038), (.03, -.02), (.034, 0), (.03, .02), (.012, .036), (0, .044)], paint('#e0b02c', .45), (b[0]+x, b[1]+y, b[2]+z+.02), 24, (1.3, x*9, y*20))
    # table laid for two
    tx, ty = -.35, -.05; wd = wood('#9a6a3c', '#5e3b1e', .32, 0, .3); cyl('ttop', .56, .035, wd, (tx, ty, .72), n=72, bev=.01); lathe('tleg', [(.05, 0), (.05, .1), (.035, .16), (.045, .3), (.035, .55), (.07, .7), (.07, .72)], gp, (tx, ty, .03), 32)
    for k in range(3): t = k*tau/3+.5; tube('foot', [(tx, ty, .16), (tx+.18*math.cos(t), ty+.18*math.sin(t), .13), (tx+.36*math.cos(t), ty+.36*math.sin(t), .025)], .024, gp)
    lin = cloth('#e9dfca', sheen=.2)
    for s_, x in ((1, tx-.3), (-1, tx+.3)):
        lathe('plate', [(0, 0), (.08, 0), (.135, .016), (.133, .02), (.08, .006), (0, .005)], wh, (x, ty-.02, .757), 56); lathe('soup', [(0, 0), (.04, 0), (.09, .035), (.1, .045), (.097, .047), (.08, .034), (0, .01)], bl, (x, ty-.02, .765), 48)
        lathe('wine', [(0, 0), (.034, 0), (.034, .003), (.005, .008), (.004, .08), (.022, .1), (.037, .14), (.034, .19), (.0325, .19), (.0355, .14), (.02, .103), (0, .098)], glass(), (x+s_*.1, ty+.2, .755), 40); lathe('red', [(0, .1), (.019, .104), (.034, .135), (0, .135)], glass(0., '#6b0d16', 1.33), (x+s_*.1, ty+.2, .755), 32); box('fork', (.018, .17, .003), metal('#c9ccce', .2), (x-s_*.17, ty-.02, .757), (0, 0, 0), .001); box('napkin', (.09, .19, .012), lin, (x-s_*.17, ty-.02, .7555), (0, 0, .05), .004)
    lathe('bottle', [(0, 0), (.036, 0), (.038, .01), (.038, .19), (.014, .24), (.0135, .3), (0, .3)], glass(.0, '#1d3a1e', 1.5), (tx+.02, ty+.27, .755), 40)
    lathe('cstick', [(.05, 0), (.045, .01), (.012, .02), (.01, .09), (.02, .1), (0, .1)], brass, (tx, ty+.02, .755), 32); cyl('candle', .011, .15, paint('#f1e9d6', .5), (tx, ty+.02, .85)); lathe('flame', [(0, 0), (.006, .008), (.005, .02), (0, .038)], glow('#ffb45e', 60), (tx, ty+.02, 1.005), 16); point('cflame', (tx, ty+.02, 1.03), 2.5, '#ff9a48', .012)
    for s_, x in ((1, tx-.82), (-1, tx+.82)): chair((x, ty-.03), 0 if s_ > 0 else pi, wd, cushion_m=cloth('#b5502f', sheen=.3))
    # enamel pendant
    px, py = tx, ty; lathe('shade', [(.035, .2), (.045, .16), (.1, .12), (.2, .02), (.205, 0), (.2, .0), (.095, .11), (.03, .15)], paint(GREEN, .25, .6), (px, py, 1.72), 64); cyl('flex', .004, 1.1, IRON(), (px, py, 1.91), n=8); lathe('bulb', [(0, 0), (.03, .02), (.034, .05), (.015, .09), (0, .1)], glow('#ffd9a0', 25), (px, py, 1.72), 24); point('pend', (px, py, 1.70), 55, '#ffc07a', .05)
    # tea towel on the range
    drape('towel', .34, .75, cloth('#e9dfca', stripe='#a8402a', sw=.33, axis=0, sheen=.15), (0, 0, 0), [], res=.02, frames=1, thick=.004, wrinkle=.0, fn=lambda x, y, z: (lambda q: (q[0], q[1], q[2]))(loc(x+.24+.012*math.sin(y*20), -.385+(-.017 if y < 0 else .017)+.008*math.sin(x*42+y*3)*min(1, abs(y)*6), .879-abs(y)*(1 if y < 0 else .8)))-0*Vector((0,0,0)) if False else loc(x+.24, -.385+(-.017 if y < 0 else .017)+.008*math.sin(x*42+y*3)*min(1, abs(y)*6), .879-abs(y)*(1 if y < 0 else .8)))
def chair(at, ang, m, cushion_m=None):
    """a plain spindle-back kitchen chair facing +x"""
    c, s = math.cos(ang), math.sin(ang); L = lambda x, y, z: (at[0]+x*c-y*s, at[1]+x*s+y*c, z); cyl('seat', .21, .035, m, L(0, 0, .43), n=48, bev=.012)
    for x, y in ((.14, .14), (.14, -.14), (-.14, .14), (-.14, -.14)): tube('leg', [L(x, y, .44), L(x*1.35, y*1.35, 0)], [.017, .012], m, smooth_path=False)
    tube('bow', [L(-.16, -.17, .45), L(-.215, -.19, .65), L(-.25, -.13, .84), L(-.262, 0, .9), L(-.25, .13, .84), L(-.215, .19, .65), L(-.16, .17, .45)], .012, m)
    for y in (-.11, -.055, 0, .055, .11): tube('sp', [L(-.17, y*.8, .45), L(-.25, y, .87-abs(y)*.35)], .006, m, smooth_path=False, n=8)
    for a in (1, -1): tube('st', [L(.165, a*.165, .2), L(-.165, a*.165, .2)], .008, m, smooth_path=False, n=8)
    if cushion_m: o = cushion('pad', .37, .37, .05, cushion_m, L(0, 0, .46), (0, 0, ang), 1., 14, 7, .004)

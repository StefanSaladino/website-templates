"""Bedroom"""
from tower import *
from room3 import fern
def build():
    i = 5; R = RI[i]; room('bedroom', Z[i]); PINK = '#c98b74'; oak = wood('#a87443', '#69421f', axis=0); brass = BRASS()
    storey(i, boards('#b8776a', .13, .45, 1.32, '#efd3c4', Z[i]), planks('#a97a4a', '#72492a', .15, .38), plaster('#ead0c2', .9, .05), stair=False, hole_up=False, sash='#e9d9c8'); flight_below(i, wood('#a87443', '#69421f', axis=1)); balustrade(R)
    rail('dado', 5, R-.035, R+.01, 1.32, 1.36, paint('#a8685a', .4))
    # bed, head to the wall, foot to the open side
    by = .98; bw, bl = 1.62, 2.05; box('frame', (bw+.06, bl+.05, .16), oak, (0, by, .16), bevel=.015); fr = [box('foot', (bw+.1, .05, .34), oak, (0, by-bl/2-.04, .14), bevel=.014)]
    for x in (-.8, .8):
        for y in (by-.95, by+.95): cyl('bl', .03, .18, oak, (x, y, 0), n=20)
    mt = box('matt', (bw, bl, .25), cloth('#f1e9db', sheen=.2), (0, by, .32), bevel=.06, seg=5); hb = ring_head(R, oak)
    li = cloth('#f0e7d8', 300, .25, vary=.05); wool = cloth('#8f2f22', 120, .6, '#e0b184', .42, 1)
    pl = [cushion('pil', .72, .48, .2, li, (sx*.4, by+.72, .57), (.62, 0, sx*.03), 1.05, 26, 3+sx, .012) for sx in (-1, 1)]; pl += [cushion('pil', .68, .46, .19, li, (sx*.39, by+.52, .575), (.42, 0, -sx*.05), 1.0, 26, 8+sx, .014) for sx in (-1, 1)]
    fl = bpy.data.objects['matt']; floor = box('catch', (6, 6, .05), None, (0, 0, -.05)); 
    duv = drape('duvet', 2.4, 1.78, li, (0, by-.32, .66), [mt, floor, fr[0]], res=.032, frames=48, thick=.035, stiff=6, wrinkle=.05, seed=4)
    solid = duv.data.copy(); prox = bpy.data.objects.new('prox', solid); Ctx.col.objects.link(prox); prox.matrix_world = duv.matrix_world.copy(); prox.modifiers.new('col', 'COLLISION'); prox.collision.thickness_outer = .05; prox.collision.cloth_friction = 12
    thr = drape('throw', 2.3, .78, wool, (0.02, by-.62, .84), [prox, floor, fr[0]], res=.03, frames=48, thick=.012, stiff=3, wrinkle=.03, seed=9, rot=(0, 0, .04)); print('THROW', [round(x, 2) for x in thr.dimensions], 'z', round(min(v.co.z for v in thr.data.vertices)+thr.location.z-Z[i], 2), round(max(v.co.z for v in thr.data.vertices)+thr.location.z-Z[i], 2), 'duvet top', round(max(v.co.z for v in duv.data.vertices)+duv.location.z-Z[i], 2)); bpy.data.objects.remove(prox); bpy.data.objects.remove(floor)
    cushion('cus', .5, .32, .16, cloth('#c98b3a', 200, .5), (0, by+.3, .60), (.55, 0, .04), 1.1, 22, 12, .008)
    # bedside tables with lamps
    for sx in (-1, 1):
        tx, ty = sx*1.16, by+.62; cyl('nt', .2, .03, oak, (tx, ty, .53), n=48, bev=.008)
        for k in range(3): t = k*tau/3+.5; tube('nl', [(tx+.13*math.cos(t), ty+.13*math.sin(t), .54), (tx+.17*math.cos(t), ty+.17*math.sin(t), 0)], [.016, .011], oak, smooth_path=False)
        lathe('lb', [(0, 0), (.07, 0), (.075, .012), (.075, .03), (.09, .1), (.075, .17), (.02, .215), (.012, .28), (0, .28)], paint('#e8dcc6', .25, .5), (tx, ty, .56), 40); lathe('ls', [(.155, 0), (.1, .19)], shade('#e8c79a'), (tx, ty, .79), 64); lathe('bulb', [(0, 0), (.028, .03), (.02, .06), (0, .07)], glow('#ffd9a0', 22), (tx, ty, .84), 20); point('bed', (tx, ty, .885), 24, '#ffc896', .035)
    box('bk', (.13, .19, .03), paint('#23404a', .6), (-1.1, by+.5, .56), (0, 0, .3), .004); lathe('glass', [(0, 0), (.028, 0), (.032, .1), (.03, .1), (.026, .006), (0, .005)], glass(), (1.08, by+.5, .56), 32)
    # wool rug, wall light over the bed, stool with a jumper at the foot, wash of pictures left out on purpose
    m = rug('#e3d3b8', '#dcc9aa', '#a55f49'); lathe('rug', [(0, 0), (1.42, 0), (1.425, .009), (1.42, .018), (0, .018)], m, (0, .27, 0), 96)
    # ladder up to the lamp, brass-railed, on the right
    la = 34; q0 = Vector(P(R-1.15, la-6, 0)); q1 = Vector(P(R-.42, la+2, H-TH+.02)); sd = (q1-q0).cross(Vector((0, 0, 1))).normalized()*.21
    for sg in (-1, 1): tube('lr', [(q0+sd*sg)[:], (q1+sd*sg)[:]], .024, oak, smooth_path=False)
    for k in range(1, 11): p = q0.lerp(q1, k/11); tube('rg', [(p-sd)[:], (p+sd)[:]], .016, oak, smooth_path=False)
def ring_head(R, oak):
    """upholstered headboard"""
    m = cloth('#24434e', 160, .5); o = box('head', (1.78, .09, .86), m, (0, 2.06, .3), bevel=.04, seg=5)
    for k in range(1, 6): box('ch', (.008, .01, .8), paint('#132830', .9), (-.89+k*1.78/6, 2.012, .33), bevel=.002)
    return o

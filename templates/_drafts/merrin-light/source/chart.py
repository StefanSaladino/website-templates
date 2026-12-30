"""Draw the sea chart as SVG: a made-up coast, depth contours, soundings, and the boat's track out to the rock.
python chart.py CASLON.ttf CASLON-ITALIC.ttf OUTDIR"""
import sys, math, numpy as np, contourpy
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
RO, IT = TTFont(sys.argv[1]), TTFont(sys.argv[2]); OUT = sys.argv[3]; INK, MAG, BUFF, BLUE, PALE, PAPER, EDGE = '#1c2b3f', '#a3195b', '#ecdba6', '#9fcbdc', '#cfe6ec', '#f7f4ea', '#c9b06a'
def glyphs(font, text, x, y, size, anchor='s', track=0.):
    gs = font.getGlyphSet(); cm = font.getBestCmap(); k = size/font['head'].unitsPerEm; names = [cm[ord(c)] for c in text]; w = sum(gs[n].width*k+track for n in names)-track; x -= {'s': 0, 'm': w/2, 'e': w}[anchor]; d = []
    for n in names: p = SVGPathPen(gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); gs[n].draw(TransformPen(p, (k, 0, 0, -k, x, y))); d.append(p.getCommands()); x += gs[n].width*k+track
    return ''.join(d)
def noise(X, Y, seed, octaves=5):
    r = np.random.RandomState(seed); Z = np.zeros_like(X); a = 1.
    for o in range(octaves):
        for _ in range(7): th = r.rand()*math.tau; f = 2**o*(.7+.6*r.rand()); Z += a*np.sin((X*math.cos(th)+Y*math.sin(th))*f+r.rand()*math.tau)/7
        a *= .56
    return Z*1.6
def draw(name, W, H, rock, quay, coast, scale):
    fit = 'xMinYMid' if name == 'wide' else 'xMidYMax'
    n = 2.; xs, ys = np.arange(0, W+1, n), np.arange(0, H+1, n); X, Y = np.meshgrid(xs, ys); q = 260.*scale; N1 = noise(X/q, Y/q, 5); N2 = noise(X/90., Y/90., 9, 4); land = coast(X, Y)+N1*64*scale+N2*21*scale+noise(X/26., Y/26., 4, 3)*4.5; dr = np.hypot((X-rock[0])*.8, Y-rock[1]); D = np.minimum(land*.075/scale, (dr-15)*.16+N2*1.6+np.maximum(0, dr-60)*.05)
    j = int(quay[1]/n) if quay[0] is None else None
    if j is not None: quay = (float(xs[np.max(np.where(land[j, :int(W*.5/n)] < 0))])+3, quay[1])
    else: i_ = int(quay[0]/n); quay = (quay[0], float(ys[np.min(np.where(land[int(H*.55/n):, i_] < 0))+int(H*.55/n)])-3)
    HX, HY, AN = (quay[0]-26, quay[1]+34, 'e') if name == 'wide' else (quay[0], quay[1]+62, 'm')
    far = [(W*.62, H*.09, 20), (W*.86, H*.74, 20), (W*.6, H*.9, 13)] if name == 'wide' else [(W*.62, H*.2, 24), (W*.9, H*.84, 18), (W*.55, H*.86, 14)]
    for a, b, s in far: D = np.minimum(D, 3.4+np.hypot(X-a, (Y-b)*1.3)/s*1.7+N2)
    cg = contourpy.contour_generator(X, Y, D); f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
    def lines(l): return ''.join('M'+'L'.join(f'{f(a)} {f(b)}' for a, b in p[::3])+('Z' if np.allclose(p[0], p[-1]) else '') for p in cg.lines(l) if len(p) > 14)
    def fill(l0, l1):
        s = ''
        for pts, off in zip(*contourpy.contour_generator(X, Y, D, fill_type='OuterOffset').filled(l0, l1)):
            for a, b in zip(off[:-1], off[1:]):
                p = pts[a:b]
                if len(p) > 8: s += 'M'+'L'.join(f'{f(u)} {f(v)}' for u, v in p[::3])+'Z'
        return s
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" preserveAspectRatio="{fit} slice"><path fill="{PAPER}" d="M0 0h{W}v{H}H0z"/><g fill-rule="evenodd"><path fill="{PALE}" d="{fill(0, 10)}"/><path fill="{BLUE}" d="{fill(0, 5)}"/><path fill="{BUFF}" d="{fill(-1e3, 0)}"/></g><g fill="none" stroke="{INK}" stroke-linejoin="round"><path stroke-width="1.7" d="{lines(0)}"/><path stroke-width=".7" opacity=".75" d="{lines(5)}"/><path stroke-width=".7" opacity=".6" d="{lines(10)}"/><path stroke-width=".7" opacity=".45" stroke-dasharray="9 4" d="{lines(20)}"/></g>']
    # soundings
    r = np.random.RandomState(3); pts = []; dig = {str(i) for i in range(10)}; s = 15.5; body = ''; track = [np.array(quay)+(np.array(rock)-np.array(quay))*t for t in np.linspace(0, 1, 60)]
    for _ in range(6000):
        x, y = r.rand()*W, r.rand()*H; d = float(D[int(y/n), int(x/n)])
        if d < 1.3 or any((x-a)**2+((y-b)*1.25)**2 < (46+min(30, d*.8))**2 for a, b in pts) or math.hypot(x-rock[0], y-rock[1]) < 62 or min(math.hypot(x-t[0], y-t[1]) for t in track) < 24 or any(a-14 < x < c+14 and b-16 < y < e+16 for a, b, c, e in CLEAR[name]): continue
        pts.append((x, y)); body += glyphs(IT, str(int(round(d))), x, y, s, 'm')
    o.append(f'<path fill="{INK}" opacity=".78" d="{body}"/>')
    # track of the boat
    a, b = np.array(quay), np.array(rock); m = (a+b)/2+np.array([(b-a)[1], -(b-a)[0]])*.13; e = b+(m-b)/np.linalg.norm(m-b)*34
    o.append(f'<path class="track" fill="none" stroke="{MAG}" stroke-width="2.4" stroke-dasharray="13 8" d="M{a[0]:.0f} {a[1]:.0f}Q{m[0]:.0f} {m[1]:.0f} {e[0]:.0f} {e[1]:.0f}"/><circle cx="{a[0]}" cy="{a[1]}" r="5" fill="{PAPER}" stroke="{INK}" stroke-width="1.8"/>')
    # the light: star, magenta flare, characteristic
    x, y = rock; star = 'M'+'L'.join(f'{x+(9 if k%2==0 else 3.6)*math.sin(k*math.pi/5):.1f} {y-(9 if k%2==0 else 3.6)*math.cos(k*math.pi/5):.1f}' for k in range(10))+'Z'
    o.append(f'<path fill="{MAG}" d="M{x+3} {y-6}c10-24 34-46 58-52c10-2 13 6 7 14c-14 19-38 34-62 41z"/><path fill="{INK}" d="{star}"/><circle cx="{x}" cy="{y}" r="1.6" fill="{PAPER}"/>')
    o.append(f'<path fill="{INK}" d="{glyphs(RO, "Merrin Rock", x+20, y+26, 27)}{glyphs(IT, "Fl 10s 36m 17M", x+20, y+47, 18)}"/>')
    hx, hy, an = HX, HY, AN; o.append(f'<path fill="{INK}" d="{glyphs(RO, "Sallow", hx, hy, 34, an)}{glyphs(IT, "Quay", hx, hy+22, 20, an)}"/>')
    sx, sy, ss = SEA[name]; o.append(f'<path fill="{INK}" opacity=".85" d="{glyphs(IT, "Sallow Sound", sx, sy, ss, "m", ss*.16)}"/>')
    # compass rose
    cx, cy, R = ROSE[name]; t = ''.join(f'M{cx+R*(.9 if k%30 else .82)*math.sin(math.radians(k)):.1f} {cy-R*(.9 if k%30 else .82)*math.cos(math.radians(k)):.1f}L{cx+R*math.sin(math.radians(k)):.1f} {cy-R*math.cos(math.radians(k)):.1f}' for k in range(0, 360, 5)); t2 = ''.join(f'M{cx+R*.62*math.sin(math.radians(k-7)):.1f} {cy-R*.62*math.cos(math.radians(k-7)):.1f}L{cx+R*.70*math.sin(math.radians(k-7)):.1f} {cy-R*.70*math.cos(math.radians(k-7)):.1f}' for k in range(0, 360, 10))
    o.append(f'<g fill="none" stroke="{MAG}" stroke-width="1.1"><circle cx="{cx}" cy="{cy}" r="{R}"/><circle cx="{cx}" cy="{cy}" r="{R*.7:.1f}"/><path d="{t}{t2}M{cx} {cy+R*.55:.1f}V{cy-R*1.16:.1f}"/></g><path fill="{MAG}" d="M{cx} {cy-R*1.3:.1f}l7 24l-7-6l-7 6z"/>'); o.append('</svg>'); s_ = ''.join(o); open(f'{OUT}/{name}.svg', 'w').write(s_); print(name, len(s_)//1024, 'KB', len(pts))
HARB = {'wide': (228, 640, 'm'), 'tall': (250, 1010, 'm')}; SEA = {'wide': (455, 205, 34), 'tall': (196, 520, 38)}; ROSE = {'wide': (470, 680, 84), 'tall': (590, 830, 78)}
CLEAR = {'wide': [(690, 240, 960, 365), (300, 170, 615, 225), (370, 550, 570, 780), (20, 600, 180, 670)], 'tall': [(500, 190, 790, 340), (20, 475, 385, 535), (490, 710, 690, 930), (150, 970, 350, 1040)]}
draw('wide', 1180, 900, (690, 300), (None, 596), lambda X, Y: (X-210)+.18*(Y-450)+62*np.exp(-((Y-600)/58)**2)+20, 1.)
draw('tall', 800, 1200, (520, 260), (262, None), lambda X, Y: (930-Y)*.9+(X-260)*.28+52*np.exp(-((X-266)/52)**2)+10, .8)

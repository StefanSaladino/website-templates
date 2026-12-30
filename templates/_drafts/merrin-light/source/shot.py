"""Cameras, sky and render settings."""
from lib import *
import tower as T, time, os
def setup(w, h, spp, thr=.03, exposure=0., look='AgX - Medium High Contrast'):
    R = S.render; R.engine = 'CYCLES'; c = S.cycles; c.device = 'CPU'; R.resolution_x, R.resolution_y = w, h; R.resolution_percentage = 100; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = thr; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'ACCURATE'
    c.max_bounces = 8; c.diffuse_bounces = 4; c.glossy_bounces = 4; c.transmission_bounces = 8; c.transparent_max_bounces = 12; c.sample_clamp_indirect = 4; c.caustics_reflective = c.caustics_refractive = False; c.use_light_tree = True; R.use_persistent_data = True
    S.view_settings.view_transform = 'AgX'
    try: S.view_settings.look = look
    except Exception as e: print(e)
    S.view_settings.exposure = exposure; R.image_settings.file_format = 'PNG'
def camera(loc, target, width=None, lens=None, shift=(0, 0)):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c); S.collection.objects.link(o); S.camera = o; o.location = loc; o.rotation_euler = (Vector(target)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36
    c.lens = lens or 36*(Vector(target)-Vector(loc)).length/width; c.shift_x, c.shift_y = shift; c.clip_end = 5000; return o
def sky(top, mid, low, glow=None, az=100., k=1., stars=0., hor=.0, seen=1.):
    """painted dusk: three-stop gradient, a warm patch where the sun went, thin cloud bars"""
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; g = G.__new__(G); g.t = w.node_tree; g.n = g.t.nodes; g.l = g.t.links; d = g.n.new('ShaderNodeTexCoord').outputs['Generated']; X, Y, Zz = g.xyz(d)
    e = g.m('ADD', Zz, hor); c = g.mix(g.rng(e, 0., .075), c3(low), c3(mid)); c = g.mix(g.rng(e, .035, .3), c, c3(top))
    # long flat bars of cloud, finer towards the horizon
    q = g.comb(g.m('MULTIPLY', X, 3.), g.m('MULTIPLY', Y, 3.), g.m('MULTIPLY', g.m('POWER', g.m('MAXIMUM', e, .0001), .6), 26.)); n = g.noise(q, 1., 7, .58, .4); band = g.m('MULTIPLY', g.rng(n, .47, .66), g.m('MULTIPLY', g.rng(e, .002, .02), g.m('SUBTRACT', 1., g.rng(e, .2, .6))))
    if glow:
        a = math.radians(az); g.vm('DOT_PRODUCT', d, (math.cos(a), math.sin(a), .03)); dp = g.n[-1].outputs['Value']; gl = g.m('MULTIPLY', g.m('POWER', g.m('MAXIMUM', dp, 0.), 9.), g.m('SUBTRACT', 1., g.rng(e, .0, .28))); c = g.mix(gl, c, c3(glow)); lit = g.mix(g.rng(e, .0, .12), mul(c3(glow), 1.25), mul(c3(low), 1.05)); dark = mul(c3(top), .8); c = g.mix(g.m('MULTIPLY', band, .8), c, g.mix(g.m('MULTIPLY_ADD', gl, .8, .15), dark, lit))
    else: c = g.mix(g.m('MULTIPLY', band, .55), c, mul(c3(mid), .55))
    if stars:
        v = g.n.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 160; g.link(d, v.inputs['Vector']); s_ = g.m('MULTIPLY', g.m('SUBTRACT', 1., g.rng(v.outputs[0], .0, .07)), g.m('POWER', g.white(g.n.new('ShaderNodeTexCoord').outputs['Generated']) if False else g.xyz(v.outputs[1])[0], 6.)); s_ = g.m('MULTIPLY', s_, g.m('SUBTRACT', 1., band)); c = g.mix(1., c, g.mix(g.m('MULTIPLY', s_, g.rng(e, .03, .3)), (0, 0, 0), (stars, stars, stars*1.1)), 'ADD')
    b = g.n.get('Background') or g.n.new('ShaderNodeBackground'); g.link(c, b.inputs[0]); b.inputs[1].default_value = k; o = g.n.get('World Output') or g.n.new('ShaderNodeOutputWorld'); g.l.new(b.outputs[0], o.inputs[0]); w.cycles.sampling_method = 'MANUAL'; w.cycles.sample_map_resolution = 512; return w
def sea(col='#0d3038', rough=.12, size=900., amp=1.):
    m = bpy.data.materials.new('sea'); m.use_nodes = True; g = G(m); p = g.pos(); g.out(c3(col), rough); g.b.inputs['IOR'].default_value = 1.33
    n = g.m('ADD', g.noise(g.vm('MULTIPLY', p, (.35, .8, 1)), 1., 6, .6), g.m('MULTIPLY', g.noise(g.vm('MULTIPLY', p, (.06, .12, 1)), 1., 4), 2.)); g.bump(n, .5*amp, .7)
    Ctx.org = Vector((0, 0, 0)); return add('sea', [(-size, -size, -2.2), (size, -size, -2.2), (size, size, -2.2), (-size, size, -2.2)], [(0, 1, 2, 3)], m, 0)
def render(path):
    t = time.time(); S.render.filepath = path; bpy.ops.render.render(write_still=True); print('RENDER', path, round(time.time()-t, 1), 's', flush=True)

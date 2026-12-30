"""Bake a room's light once, so every picture of the film shares it: no noise that crawls, and quick frames.
python bake.py ROOM [--res 2048] [--spp 128]  writes baked/ROOM.blend with the light packed in."""
import argparse, importlib, os; ap = argparse.ArgumentParser(); ap.add_argument('room', type=int); ap.add_argument('--res', type=int, default=2048); ap.add_argument('--spp', type=int, default=64); ap.add_argument('--big', type=int, default=4096)
A = ap.parse_args()
from shot import *; import light
i = A.room; NAME = {1: 'hall', 2: 'kitchen', 3: 'bath', 4: 'library', 5: 'bedroom'}[i]; t0 = time.time(); T.FILM['on'] = True
importlib.import_module(f'room{i}').build(); light.room(i); sea(); col = bpy.data.collections[NAME]
# stand-ins for the rooms above and below, so no sky falls through the stair holes
Ctx.col = S.collection; Ctx.org = Vector((0, 0, T.Z[i]))
stand = [cyl('above', 3.2, .02, glow('#e8c9a8', .22 if i < 4 else .1), (0, 0, T.H+2.2)), cyl('below', 3.2, .02, glow('#e8c9a8', .16), (0, 0, -T.H+.3))]; S.collection.objects.link(stand[0]) if False else None
SKIP = ('glass', 'pane', 'glow', 'lens', 'fire', 'chalkface', 'shade', 'metal')
def live(o): return all(m and m.name.startswith(SKIP) for m in o.data.materials)
obs = []
for o in col.objects:
    if o.name == 'water': o.visible_shadow = False; o.hide_render = True
for o in list(col.objects):
    if o.type != 'MESH' or not o.data.polygons: continue
    if o.modifiers: apply(o)
    if o.data.users > 1: o.data = o.data.copy()
    if not live(o):
        obs.append(o); bm = bmesh.new(); bm.from_mesh(o.data)   # a closed shape turned inside out would bake black
        if bm.faces and not any(e.is_boundary for e in bm.edges) and bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data); print('TURNED', o.name)
        if i == 3 and o.name == 'mat': bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data)
        if i == 3 and o.name == 'tubin':   # inside faces look in and up, the lip looks out
            bm.normal_update(); turn = []
            for f in bm.faces:
                q = f.calc_center_median(); x, y = (q.x+.62)/.86, (q.y-.55)/.39; ro = (abs(x)**2.35+abs(y)**2.35)**(1/2.35); s = -1 if ro < 1.035 else 1; v = Vector((s*x, s*y, .8)); turn += [f] if f.normal.dot(v) < 0 else []
            bmesh.ops.reverse_faces(bm, faces=turn); bm.to_mesh(o.data); print('INNER', len(turn), len(bm.faces))
        bm.free()
img = bpy.data.images.new(f'lm{i}', A.res, A.res, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'
own = {}
for o in obs:
    o.data.uv_layers.new(name='LM'); o.data.uv_layers.active = o.data.uv_layers['LM']
    for s in o.material_slots:
        m = s.material
        if m.name.startswith(SKIP): continue
        if m.name not in own: c = m.copy(); c.name = f'{m.name}@{i}'; own[m.name] = c
        s.material = own[m.name]
for o in obs:
    at = o.data.attributes.new('oc', 'FLOAT_VECTOR', 'POINT'); co = np.empty(len(o.data.vertices)*3, np.float32); o.data.vertices.foreach_get('co', co); at.data.foreach_set('vector', co)
for m in own.values():
    t = m.node_tree
    for n in list(t.nodes):
        if n.type == 'TEX_COORD':
            q = t.nodes.new('ShaderNodeAttribute'); q.attribute_name = 'oc'
            for l in list(n.outputs['Object'].links): t.links.new(q.outputs['Vector'], l.to_socket)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0., area_weight=0, correct_aspect=False, scale_to_bounds=False); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.5/A.res, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT'); print('UV', len(obs), round(time.time()-t0, 1), flush=True)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.join(); one = bpy.context.view_layer.objects.active; one.name = f'room{i}'; one.data.uv_layers.active = one.data.uv_layers['LM']; print('JOIN', len(one.data.polygons), round(time.time()-t0, 1), flush=True)
nodes = {}
for m in own.values(): n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; u = m.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map = 'LM'; m.node_tree.links.new(u.outputs[0], n.inputs[0]); m.node_tree.nodes.active = n; nodes[m] = n
setup(64, 64, A.spp); c = S.cycles; c.use_denoising = False; c.use_adaptive_sampling = True; c.adaptive_threshold = .02
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4, use_clear=True, uv_layer='LM'); img.update(); print('LIGHT', round(time.time()-t0, 1), flush=True)
os.makedirs('baked', exist_ok=True); D = os.path.abspath('baked')
def clean(im, res, path):
    """run the light through the denoiser by photographing it flat"""
    s = bpy.data.scenes.new('flat'); s.render.engine = 'CYCLES'; s.cycles.samples = 1; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPENIMAGEDENOISE'; s.cycles.denoising_input_passes = 'RGB'; s.cycles.pixel_filter_type = 'BOX'; s.cycles.filter_width = .01; s.render.resolution_x = s.render.resolution_y = res; s.view_settings.view_transform = 'Raw'; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '16'
    me = bpy.data.meshes.new('q'); me.from_pydata([(0, 0, 0), (1, 0, 0), (1, 1, 0), (0, 1, 0)], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); m = bpy.data.materials.new('q'); m.use_nodes = True; g = G(m); t = g.n.new('ShaderNodeTexImage'); t.image = im; t.interpolation = 'Closest'; e = g.n.new('ShaderNodeEmission'); g.l.new(t.outputs[0], e.inputs[0]); g.l.new(e.outputs[0], g.n['Material Output'].inputs[0]); me.materials.append(m); o = bpy.data.objects.new('q', me); s.collection.objects.link(o)
    cd = bpy.data.cameras.new('q'); cd.type = 'ORTHO'; cd.ortho_scale = 1; co = bpy.data.objects.new('q', cd); co.location = (.5, .5, 1); s.collection.objects.link(co); s.camera = co; s.render.filepath = path; bpy.ops.render.render(write_still=True, scene=s.name); bpy.data.scenes.remove(s); r = bpy.data.images.load(path); r.colorspace_settings.name = 'Non-Color'; return r
img.update(); lm = clean(img, A.res, f'{D}/lm{i}.exr'); print('CLEAN', round(time.time()-t0, 1), flush=True)
# colour times light times small relief, into one sharp picture of the whole room
big = bpy.data.images.new(f'full{i}', A.big, A.big, float_buffer=True, alpha=False); big.colorspace_settings.name = 'Non-Color'
for m, n in nodes.items():
    g = G(m); b = g.b; n.image = lm; n.interpolation = 'Linear'; bc = b.inputs['Base Color']; src = bc.links[0].from_socket if bc.links else tuple(bc.default_value)[:3]; light_ = n.outputs[0]; nn = b.inputs['Normal']
    if nn.links:
        N0 = g.n.new('ShaderNodeNewGeometry').outputs['Normal']; L = (-.35, -.6, .72); g.vm('DOT_PRODUCT', nn.links[0].from_socket, L); d1 = g.n[-1].outputs['Value']; g.vm('DOT_PRODUCT', N0, L); d0 = g.n[-1].outputs['Value']; k = g.m('MAXIMUM', g.m('MULTIPLY_ADD', g.m('SUBTRACT', d1, d0), .85, 1.), .2); light_ = g.vm('SCALE', light_, None); g.link(k, g.n[-1].inputs['Scale'])
    e = g.n.new('ShaderNodeEmission'); g.link(g.mix(1., src, light_, 'MULTIPLY'), e.inputs[0]); out = g.n['Material Output']; old = out.inputs[0].links[0].from_socket; g.l.new(e.outputs[0], out.inputs[0]); t = g.n.new('ShaderNodeTexImage'); t.image = big; u = g.n.new('ShaderNodeUVMap'); u.uv_map = 'LM'; g.l.new(u.outputs[0], t.inputs[0]); g.n.active = t; nodes[m] = (t, old)
c.samples = 6; c.use_adaptive_sampling = False; bpy.ops.object.bake(type='EMIT', margin=4, use_clear=True, uv_layer='LM'); print('COLOUR', round(time.time()-t0, 1), flush=True)
S.render.image_settings.file_format = 'OPEN_EXR'; S.render.image_settings.color_depth = '16'; S.render.image_settings.color_mode = 'RGB'; S.view_settings.view_transform = 'Raw'; S.view_settings.look = 'None'; S.view_settings.exposure = 0; big.save_render(f'{D}/full{i}.exr', scene=S); fin = bpy.data.images.load(f'{D}/full{i}.exr'); fin.colorspace_settings.name = 'Non-Color'
RELIEF = ('tiles', 'flags', 'planks', 'leather', 'rubble')   # where the shine shows the surface
for m, (t, old) in nodes.items():
    g = G(m); b = g.b; e = g.n.new('ShaderNodeEmission'); t.image = fin; g.l.new(t.outputs[0], e.inputs[0])
    for s_ in ('Base Color', 'Roughness', 'Normal'):
        q = b.inputs[s_]
        if q.links and not (s_ == 'Normal' and m.name.startswith(RELIEF)) and not (s_ == 'Roughness' and m.name.startswith('tiles')): g.l.remove(q.links[0])
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    if not b.inputs['Roughness'].links: b.inputs['Roughness'].default_value = {'plaster': .9, 'rubble': .75, 'boards': .45, 'wood': .42, 'planks': .4, 'flags': .5, 'paint': .32, 'cloth': .9, 'oilskin': .6, 'leather': .4, 'rug': 1.}.get(m.name.split('_')[0], .5)
    ad = g.n.new('ShaderNodeAddShader'); g.l.new(e.outputs[0], ad.inputs[0]); g.l.new(old, ad.inputs[1]); out = g.n['Material Output']; g.l.new((e if m.name.startswith(('cloth', 'rug', 'plaster')) else ad).outputs[0], out.inputs[0])
for o in stand: bpy.data.objects.remove(o)
for o in list(S.collection.objects):
    if o.name.startswith('sea'): bpy.data.objects.remove(o)
    elif o.name.startswith('fill'): S.collection.objects.unlink(o); col.objects.link(o)
for o in col.objects:
    if o.name == 'water': o.hide_render = False
bpy.ops.wm.save_as_mainfile(filepath=f'{D}/{NAME}.blend'); print('SAVED', round(time.time()-t0, 1), flush=True)

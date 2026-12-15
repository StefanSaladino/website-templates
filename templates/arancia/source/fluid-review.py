"""A05.3.4b: transfer actual cached liquid meshes into original Cycles studio.
Two invocations: extract from baked physical scene; render from can-studio.blend.
No procedural jet, static fill replacement, or new simulation.
"""
import bpy,bmesh,json,sys,argparse,math
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
p=argparse.ArgumentParser()
p.add_argument('--mode',choices=['extract','render'],required=True)
p.add_argument('--meshes',required=True)
p.add_argument('--out',required=True)
p.add_argument('--no-denoise',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
meshpath=Path(a.meshes).resolve();meshpath.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
if a.no_denoise:scene.cycles.use_denoising=False
frames=(3,10,18,25,30,36)
def extract():
 domain=scene.objects['Metre-scale liquid domain']
 mod=next(m for m in domain.modifiers if m.type=='FLUID')
 cache=Path(mod.domain_settings.cache_directory)
 assert cache.is_dir(),str(cache)
 checks={}
 for f in frames:
  scene.frame_set(f);bpy.context.view_layer.update()
  ev=domain.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh()
  # World-space metres, not local domain coordinates.
  vv=[tuple(ev.matrix_world@v.co) for v in me.vertices]
  faces=[tuple(poly.vertices) for poly in me.polygons]
  bm=bmesh.new()
  v=[bm.verts.new(x) for x in vv]
  for face in faces:
   try:bm.faces.new([v[i] for i in face])
   except ValueError:pass
  closed=bool(bm.faces) and all(e.is_manifold for e in bm.edges)
  volume=abs(bm.calc_volume(signed=True))*1e6 if closed else None
  bm.free()
  # Conservative leak screening against the inner collider profile.
  def inner(z):
   prof=[(.011,.0294),(.024,.0321),(.064,.0335),(.1325,.034)]
   for (z0,r0),(z1,r1) in zip(prof,prof[1:]):
    if z<=z1:return r0+(r1-r0)*max(0,min(1,(z-z0)/(z1-z0)))
   return .034
  below=[v for v in vv if .012<v[2]<.130]
  outside=[v for v in below if math.hypot(v[0],v[1])>inner(v[2])+.002]
  checks[str(f)]={'vertices':len(vv),'faces':len(faces),'closed':closed,'world_mesh_volume_ml':volume,'below_rim_vertices':len(below),'outside_inner_profile_plus_2mm':len(outside),'below_floor_vertices':sum(v[2]<.009 for v in vv)}
  (meshpath/('%03d.json'%f)).write_text(json.dumps({'vertices_m':vv,'faces':faces},separators=(',',':')))
  ev.to_mesh_clear()
 assert any(x['vertices']>8 for x in checks.values()),checks
 (out/'mesh-review.json').write_text(json.dumps({'units':'metres','samples':checks,'note':'Reconstructed world-space mesh volume, not independently measured delivered mass. Outside-profile counts are surface samples, not leaked volume.'},indent=2))
def render():
 ice=[o for o in scene.objects if o.name.startswith('Ice | ')]
 glass=scene.objects['Highball hollow shell'];root=scene.objects['ARANCIA | rigid can rig']
 nozzle=next(o for o in root.children if o.type=='EMPTY' and 'inlet' in o.name)
 for o in scene.objects:
  if o.name.startswith(('Filled benchmark','Benchmark bubble','Optical cavity')):o.hide_render=True
 # The bake used this actual inlet position. Register the original rigid can
 # to it, rather than assuming the earlier optimized point is identical.
 bpy.context.view_layer.update()
 goal=Vector((-.14,0,1.91));root.location+=goal-nozzle.matrix_world.translation
 bpy.context.view_layer.update();err=(nozzle.matrix_world.translation-goal).length
 assert err<1e-4,err
 cam=scene.camera
 cam.location=(-.47,-6.2,2.0);cam.rotation_euler=(Vector((-.47,0,1.11))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=57
 scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100
 scene.cycles.samples=64 if not a.no_denoise else 96
 juice=bpy.data.materials['Blood orange | transmissive liquid'].copy()
 juice.name='Unapproved simulated liquid look'
 for n in juice.node_tree.nodes:
  if n.type=='VOLUME_ABSORPTION':
   n.inputs['Density'].default_value=1.65;n.inputs['Color'].default_value=(.92,.22,.075,1)
 def clay(name,color):
  m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
  n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Roughness'].default_value=.42
  return m
 diagnostic=clay('Diagnostic liquid',(.75,.15,.025))
 proxy=clay('Diagnostic ice',(.35,.42,.48))
 old=[o.data.materials[0] for o in ice]
 bounds=[]
 for f in (10,25,36):
  data=json.loads((meshpath/('%03d.json'%f)).read_text())
  if len(data['vertices_m'])<=8:continue
  me=bpy.data.meshes.new('Simulated mesh %d'%f)
  # Studio units are decimetres; transform exactly once.
  me.from_pydata([[x*10 for x in v] for v in data['vertices_m']],[],data['faces']);me.update()
  o=bpy.data.objects.new('Cached liquid frame %d'%f,me);scene.collection.objects.link(o);me.materials.append(juice)
  for poly in me.polygons:poly.use_smooth=True
  for ch in root.children:ch.hide_render=f>=30
  scene.render.filepath=str(out/('studio-%03d.png'%f));bpy.ops.render.render(write_still=True)
  # Diagnostic view with opaque ice/liquid and glass hidden. No optical
  # artifacts can conceal a leaking or broken surface.
  for ch in root.children:ch.hide_render=True
  glass.hide_render=True
  for i in ice:i.data.materials[0]=proxy
  me.materials[0]=diagnostic
  scene.render.filepath=str(out/('diagnostic-%03d.png'%f));bpy.ops.render.render(write_still=True)
  glass.hide_render=False
  for i,m in zip(ice,old):i.data.materials[0]=m
  bounds.append(f);bpy.data.objects.remove(o,do_unlink=True);bpy.data.meshes.remove(me)
 assert bounds,'No nontrivial cached frame to render'
 (out/'render-review.json').write_text(json.dumps({'frames_rendered':bounds,'nozzle_error_mm':err*100,'source':'actual cached mesh','static_can_pose':True,'static_ice':True,'material_approved':False,'diagnostics':'glass hidden, opaque ice and liquid'},indent=2))
if a.mode=='extract':extract()
else:render()

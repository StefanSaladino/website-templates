"""Extended physical pour and product close-up; actual 90-frame cache, no production media."""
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
pmeta=meshpath/'registration.json'
def mesh_payload(o):
 ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh()
 result={'vertices_m':[tuple(ev.matrix_world@v.co) for v in me.vertices],'faces':[tuple(p.vertices) for p in me.polygons]}
 ev.to_mesh_clear();return result
def review_frames(meta):
 return list(range(1,meta['end']+1))
def extract():
 domain=scene.objects['Metre-scale liquid domain']
 mod=next(m for m in domain.modifiers if m.type=='FLUID')
 cache=Path(mod.domain_settings.cache_directory)
 assert cache.is_dir(),str(cache)
 source_meta=json.loads((cache.parent/'fluid-checks.json').read_text())
 gate=json.loads((cache.parent/'pour-gate.json').read_text())
 meta={'stop':source_meta['inflow_stop_frame'],'end':source_meta['frames'],'inlet_m':source_meta['inlet_center_m'],'screening_pass':gate['screening_pass'],'variant':source_meta['variant'],'ice':{}}
 scene.frame_set(1);bpy.context.view_layer.update()
 for o in scene.objects:
  if o.name.startswith('Ice | '):
   # Export actual evaluated baked collider geometry, including applied bevel.
   meta['ice'][o.name]=mesh_payload(o)
 assert len(meta['ice'])==6
 assert meta['end']==90 and meta['stop']==65 and meta['screening_pass'] and meta['variant']=='extended',meta
 pmeta.write_text(json.dumps(meta,separators=(',',':')))
 (out/'pour-gate.json').write_text(json.dumps(gate,indent=2))
 checks={}
 for f in review_frames(meta):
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
 meta=json.loads(pmeta.read_text())
 ice=[o for o in scene.objects if o.name.startswith('Ice | ')]
 # Replace original ice mesh with exact evaluated world-space baked geometry.
 # Retain its material, not its original object transform or bevel.
 for o in ice:
  oldmat=o.data.materials[0]
  payload=meta['ice'][o.name]
  me=bpy.data.meshes.new(o.name+' | registered collider')
  me.from_pydata([[x*10 for x in v] for v in payload['vertices_m']],[],payload['faces']);me.update()
  me.materials.append(oldmat)
  for poly in me.polygons:poly.use_smooth=True
  o.modifiers.clear();o.parent=None;o.data=me
  from mathutils import Matrix
  o.matrix_world=Matrix.Identity(4)
 glass=scene.objects['Highball hollow shell'];root=scene.objects['ARANCIA | rigid can rig']
 nozzle=next(o for o in root.children if o.type=='EMPTY' and 'inlet' in o.name)
 for o in scene.objects:
  if o.name.startswith(('Filled benchmark','Benchmark bubble','Optical cavity')):o.hide_render=True
 # The bake used this actual inlet position. Register the original rigid can
 # to it, rather than assuming the earlier optimized point is identical.
 bpy.context.view_layer.update()
 goal=Vector(meta['inlet_m'])*10;root.location+=goal-nozzle.matrix_world.translation
 bpy.context.view_layer.update();err=(nozzle.matrix_world.translation-goal).length
 assert err<1e-4,err
 # Record the can's lowest vertex as a conservative vertical clearance check.
 can_vertices=[ch.matrix_world@v.co for ch in root.children if ch.type=='MESH' for v in ch.data.vertices]
 min_can_z=min(v.z for v in can_vertices)
 clearance_mm=(min_can_z-1.325)*100
 cam=scene.camera
 cam.location=(-.47,-6.2,2.0);cam.rotation_euler=(Vector((-.47,0,1.11))-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=57
 scene.render.resolution_x=512;scene.render.resolution_y=512;scene.render.resolution_percentage=100
 cam.data.lens=60
 floor=bpy.data.materials['Burgundy lacquer'].node_tree.nodes.get('Principled BSDF')
 floor.inputs['Roughness'].default_value=.75
 floor.inputs['Base Color'].default_value=(.065,.009,.014,1)
 scene.cycles.samples=48;scene.cycles.use_denoising=not a.no_denoise
 juice=bpy.data.materials['Blood orange | transmissive liquid'].copy()
 juice.name='Unapproved simulated liquid look'
 bsdf=juice.node_tree.nodes.get('Principled BSDF')
 bsdf.inputs['Base Color'].default_value=(.96,.43,.12,1)
 bsdf.inputs['Roughness'].default_value=.075
 bsdf.inputs['Transmission Weight'].default_value=.88
 for n in juice.node_tree.nodes:
  if n.type=='VOLUME_ABSORPTION':
   n.inputs['Density'].default_value=.85;n.inputs['Color'].default_value=(.94,.29,.065,1)
 def clay(name,color):
  m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
  n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Roughness'].default_value=.42
  return m
 diagnostic=clay('Diagnostic liquid',(.75,.15,.025))
 proxy=clay('Diagnostic ice',(.35,.42,.48))
 old=[o.data.materials[0] for o in ice]
 bounds=[]
 pose=root.location.copy()
 framing=[]
 initial_cam=cam.location.copy();initial_target=Vector((-.47,0,1.11))
 final_cam=Vector((0,-3.65,1.10));final_target=Vector((0,0,.68))
 (out/'frames').mkdir(exist_ok=True)
 for f in review_frames(meta):
  data=json.loads((meshpath/('%03d.json'%f)).read_text())
  if len(data['vertices_m'])<=8:raise RuntimeError('Missing liquid at frame %s'%f)
  me=bpy.data.meshes.new('Simulated mesh %d'%f)
  # Studio units are decimetres; transform exactly once.
  me.from_pydata([[x*10 for x in v] for v in data['vertices_m']],[],data['faces']);me.update()
  o=bpy.data.objects.new('Cached liquid frame %d'%f,me);scene.collection.objects.link(o);me.materials.append(juice)
  for poly in me.polygons:poly.use_smooth=True
  # Maintain aperture alignment through the last emitting frame; then
  # lift the rigid can upward and left, with no artificial liquid motion.
  t=max(0,min(1,(f-meta['stop']-1)/max(1,meta['end']-meta['stop']-1)))
  eased=t*t*(3-2*t)
  root.location=pose+Vector((-2.25*eased,0,2.0*eased))
  # Delay camera move until the liquid stream has ceased; smooth the move
  # into a centered hero product shot. Do not move the glass or liquid.
  u=max(0,min(1,(f-meta['stop']-5)/max(1,meta['end']-meta['stop']-5)))
  u=u*u*(3-2*u)
  cam.location=initial_cam.lerp(final_cam,u)
  target=initial_target.lerp(final_target,u)
  cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
  bpy.context.view_layer.update()
  if f in (1,meta['stop'],meta['end']):
   projected=[world_to_camera_view(scene,cam,glass.matrix_world@v.co) for v in glass.data.vertices]
   framing.append({'frame':f,'glass_bounds_uv':[min(v.x for v in projected),min(v.y for v in projected),max(v.x for v in projected),max(v.y for v in projected)]})
  for ch in root.children:ch.hide_render=False
  scene.render.filepath=str(out/'frames'/('%03d.png'%f));bpy.ops.render.render(write_still=True)
  bounds.append(f);bpy.data.objects.remove(o,do_unlink=True);bpy.data.meshes.remove(me)
 assert bounds==review_frames(meta),'Missing motion frames'
 final=framing[-1]['glass_bounds_uv']
 assert .02<final[0]<final[2]<.98 and .02<final[1]<final[3]<.98,final
 (out/'render-review.json').write_text(json.dumps({'frames_rendered':bounds,'nozzle_error_mm':err*100,'source':'actual cached mesh','static_can_pose':False,'can_exit':'eased rigid translation after emission','camera':'fixed during pour, eased centered product close-up after frame 70','framing':framing,'static_ice':True,'ice_exact_baked_meshes':True,'conservative_can_above_rim_mm':clearance_mm,'source_gate_pass':meta['screening_pass'],'variant':meta['variant'],'material_approved':False,'diagnostics':'all consecutive frames, actual baked liquid, no interpolation'},indent=2))
if a.mode=='extract':extract()
else:render()

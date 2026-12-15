"""Calibrate mesh radius against the known-volume stable pool, without changing its solver."""
import bpy,bmesh,sys,math,json,argparse
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--mesh-radius',type=float,choices=[1.0,1.5],required=True);p.add_argument('--no-denoise',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
a.mode='pool';a.variant='flip-no-fractions'
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
if a.no_denoise:scene.cycles.use_denoising=False
ice=[o for o in scene.objects if o.name.startswith('Ice | ')]
assert len(ice)==6
if a.mode=='pool':ice=[]
liquid=next(o for o in scene.objects if o.name.startswith('Filled benchmark'))
glass=scene.objects['Highball hollow shell']
root=scene.objects['ARANCIA | rigid can rig']
def active(o):
 bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
def save(name):bpy.ops.wm.save_as_mainfile(filepath=str(out/name))
def render(name):
 scene.render.filepath=str(out/name);bpy.ops.render.render(write_still=True)
def point_camera(loc,target,lens):
 cam=scene.camera;cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens
def lathe_proxy():
 # Thick collision shell: inner surface closely follows the visual highball.
 # This is intentionally thicker externally than the glass render mesh to
 # reduce voxel leakage at a feasibility resolution.
 prof=[(0,-.006),(.049,-.006),(.049,.1325),(.034,.1325),(.0335,.064),(.0321,.024),(.0294,.012),(0,.011)]
 n=96;vs=[];rings=[]
 for r,z in prof:
  if r==0:rings.append([len(vs)]);vs.append((0,0,z))
  else:rings.append(list(range(len(vs),len(vs)+n)));vs.extend((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z) for i in range(n))
 fs=[]
 for x,y in zip(rings,rings[1:]):
  for i in range(n):
   j=(i+1)%n
   if len(x)==1:fs.append((x[0],y[j],y[i]))
   elif len(y)==1:fs.append((x[i],x[j],y[0]))
   else:fs.append((x[i],x[j],y[j],y[i]))
 me=bpy.data.meshes.new('Thick liquid collision shell');me.from_pydata(vs,[],fs);me.update()
 bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
 o=bpy.data.objects.new('Simulation glass shell',me);scene.collection.objects.link(o);return o
def bake():
 # Convert retained visible geometry to physical metres in this independent scene.
 # We don't alter the original studio artifact.
 for o in list(scene.objects):
  if o not in [glass,*ice] and o.type not in {'CAMERA','LIGHT'}:bpy.data.objects.remove(o,do_unlink=True)
 for o in [glass,*ice]:
  active(o)
  # Apply bevel before scale to preserve exact visible collision shape.
  for mod in list(o.modifiers):bpy.ops.object.modifier_apply(modifier=mod.name)
  o.scale*=.1;o.location*=.1;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for o in list(scene.objects):
  if o.type in {'CAMERA','LIGHT'}:bpy.data.objects.remove(o,do_unlink=True)
 # Recess top collider below rim. Geometry variant, not buoyancy.
 if a.mode=='recessed':
  upper=next(o for o in ice if o.name=='Ice | upper')
  highest=max((upper.matrix_world@v.co).z for v in upper.data.vertices)
  upper.location.z-=max(0,highest-.125)
  bpy.context.view_layer.update()
 proxy=lathe_proxy()
 # Explicit overlapping solid floor, not dependent on the concave shell's SDF.
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.048,depth=.025,location=(0,0,-.0007))
 floor_proxy=bpy.context.object;floor_proxy.name='Independent thick base effector';floor_proxy.hide_render=True
 for o in [proxy,floor_proxy,*ice]:
  active(o);m=o.modifiers.new('Liquid collision','FLUID');m.fluid_type='EFFECTOR';bpy.context.view_layer.update();m.effector_settings.surface_distance=1.0
 proxy.hide_render=True
 glass.hide_render=True
 scene.gravity=(0,0,-9.81);scene.render.fps=30;scene.frame_start=1;scene.frame_end=36
 if a.mode=='pool':
  bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.025,depth=.016,location=(0,0,.024))
 else:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=.0042,location=(-.006,0,.159))
 emitter=bpy.context.object;emitter.name='Initial volume or revised inlet'
 f=emitter.modifiers.new('Liquid source','FLUID');f.fluid_type='FLOW';bpy.context.view_layer.update();s=f.flow_settings;s.flow_type='LIQUID'
 s.flow_behavior='GEOMETRY' if a.mode=='pool' else 'INFLOW'
 if a.mode=='recessed':
  s.use_initial_velocity=True;s.velocity_coord=(.12,0,-.38)
  s.use_inflow=True;s.keyframe_insert(data_path='use_inflow',frame=1);s.keyframe_insert(data_path='use_inflow',frame=25);s.use_inflow=False;s.keyframe_insert(data_path='use_inflow',frame=26)
 emitter.hide_render=True
 bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.100))
 domain=bpy.context.object;domain.name='Metre-scale liquid domain';domain.dimensions=(.120,.120,.240);active(domain);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 m=domain.modifiers.new('Mantaflow liquid domain','FLUID');m.fluid_type='DOMAIN';bpy.context.view_layer.update();ds=m.domain_settings
 ds.domain_type='LIQUID';ds.resolution_max=144;ds.cache_type='ALL';ds.cache_directory=str(out/'cache');ds.cache_frame_start=1;ds.cache_frame_end=36;ds.use_mesh=True;ds.mesh_scale=2;ds.timesteps_min=4;ds.timesteps_max=12
 ds.simulation_method='APIC' if a.variant=='apic-zero' else 'FLIP'
 ds.use_fractions=a.variant!='flip-no-fractions'
 ds.use_diffusion=False
 ds.surface_tension=0.0
 ds.flip_ratio=.90
 ds.mesh_particle_radius=a.mesh_radius
 assert abs(ds.mesh_particle_radius-a.mesh_radius)<1e-6
 # Read effective required settings, then record optional version-specific
 # RNA properties separately so a logging alias cannot abort a valid bake.
 required=('simulation_method','use_fractions','use_diffusion','surface_tension','flip_ratio','resolution_max','timesteps_min','timesteps_max')
 settings={k:getattr(ds,k) for k in required}
 optional=('particle_number','particle_min','particle_max','particle_radius','particle_randomness','particle_band_width','mesh_particle_radius','mesh_smoothen_pos','mesh_smoothen_neg','time_scale','cfl_condition')
 available={prop.identifier for prop in ds.bl_rna.properties}
 settings.update({k:getattr(ds,k) for k in optional if k in available})
 settings['unavailable_optional_properties']=[k for k in optional if k not in available]
 assert settings['simulation_method']==('APIC' if a.variant=='apic-zero' else 'FLIP')
 assert settings['use_fractions']==(a.variant!='flip-no-fractions')
 assert settings['surface_tension']==0.0 and not settings['use_diffusion']
 print('Effective solver configuration:',json.dumps(settings),flush=True)
 scene.frame_set(1);active(domain);save('fluid-smoke.blend')
 result=bpy.ops.fluid.bake_all()
 if 'FINISHED' not in result:raise RuntimeError('Bake did not finish: '+str(result))
 # Inspect cached evaluated geometry; no volume claim without measuring
 # leakage and delivered flux over the full sequence.
 counts={}
 for frame in [1,3,10,18,25,30,36]:
  scene.frame_set(frame);bpy.context.view_layer.update();ev=domain.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh()
  world=[ev.matrix_world@v.co for v in me.vertices]
  bm=bmesh.new();bm.from_mesh(me);closed=bool(bm.faces) and all(e.is_manifold for e in bm.edges)
  volume=abs(bm.calc_volume(signed=True))*1e6 if closed else None;bm.free()
  below=[v for v in world if v.z<.130 and v.z>.012]
  outside=[v for v in below if v.xy.length>.035]
  # Connected mesh components classified by vertex centroid. This is a screening
  # metric, not a clipped or independently measured liquid volume.
  parent=list(range(len(world)))
  def find(i):
   while parent[i]!=i:
    parent[i]=parent[parent[i]];i=parent[i]
   return i
  for e in me.edges:
   i,j=map(find,e.vertices)
   if i!=j:parent[j]=i
  groups={}
  for i,v in enumerate(world):
   k=find(i)
   if k not in groups:groups[k]=[Vector((0,0,0)),0,0.]
   groups[k][0]+=v;groups[k][1]+=1
  me.calc_loop_triangles()
  for tr in me.loop_triangles:
   i,j,k=tr.vertices
   groups[find(i)][2]+=world[i].dot(world[j].cross(world[k]))/6*1e6
  components=[]
  for v,n,vol in groups.values():
   c=v/n;components.append({'centroid_mm':[float(x*1000) for x in c],'mesh_volume_ml':abs(vol),'vertices':n,'centroid_below_floor':c.z<.009,'centroid_outside_vessel':c.xy.length>.035})
  components.sort(key=lambda c:-c['mesh_volume_ml'])
  counts[str(frame)]={'vertices':len(me.vertices),'faces':len(me.polygons),'closed_mesh':closed,'estimated_mesh_volume_ml':volume,'vertices_below_rim':len(below),'sampled_vertices_outside_inner_radius':len(outside),'vertices_below_floor':sum(v.z<.009 for v in world),'component_count':len(components),'below_floor_centroid_component_volume_ml':sum(c['mesh_volume_ml'] for c in components if c['centroid_below_floor']),'external_centroid_component_volume_ml':sum(c['mesh_volume_ml'] for c in components if c['centroid_outside_vessel']),'largest_components':components[:8],'bounds_m':[[min(v[i] for v in world) for i in range(3)],[max(v[i] for v in world) for i in range(3)]] if world else None}
  ev.to_mesh_clear()
 files=list((out/'cache'/'mesh').glob('*'))
 assert len(files)>0,'No liquid mesh cache generated'
 assert any(v['vertices']>8 for v in counts.values()),counts
 (out/'fluid-checks.json').write_text(json.dumps({'blender':bpy.app.version_string,'frames':36,'fps':30,'resolution':144,'domain_metres':[.120,.120,.240],'mesh_cache_files':len(files),'mesh_counts':counts,'inflow_speed_m_s':None if a.mode=='pool' else [.12,0,-.38],'authored_initial_ml':math.pi*.025**2*.016*1e6 if a.mode=='pool' else None,'mode':a.mode,'variant':a.variant,'mesh_radius':a.mesh_radius,'solver_settings':settings,'static_ice':a.mode=='recessed','short_feasibility_test':True,'independent_floor':True,'upper_ice_recessed':a.mode=='recessed','limitations':['Thickened collider shell','No measured mass conservation or leakage yet','Static ice','No final materials or website playback']},indent=2))
 save('fluid-smoke.blend')
bake()

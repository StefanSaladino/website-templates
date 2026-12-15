"""A05.3.4a: independent optical variants and a short Mantaflow feasibility bake.
Run against can-studio.blend. Nothing here changes live playback.
"""
import bpy,bmesh,sys,math,json,argparse
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--mode',choices=['optics','bake'],required=True);p.add_argument('--no-denoise',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
if a.no_denoise:scene.cycles.use_denoising=False
ice=[o for o in scene.objects if o.name.startswith('Ice | ')]
assert len(ice)==6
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
def optics():
 # Same geometry, camera and light set for both variants.
 for o in root.children:o.hide_render=True
 liquid.hide_render=False
 for m in liquid.modifiers:m.show_render=False;m.show_viewport=False
 for o in scene.objects:
  if o.name.startswith(('Benchmark bubble','Optical cavity')):o.hide_render=True
 scene.cycles.samples=128
 scene.render.resolution_x=768;scene.render.resolution_y=768
 point_camera((.11,-4.5,1.49),(0,0,.77),76)
 juice=bpy.data.materials['Blood orange | transmissive liquid'];nt=juice.node_tree
 absorption=next(n for n in nt.nodes if n.type=='VOLUME_ABSORPTION')
 absorption.inputs['Color'].default_value=(.92,.22,.075,1)
 absorption.inputs['Density'].default_value=1.65
 # Add very weak scattering for suspended pulp; this is a look-development
 # approximation, not measured optical coefficients for a real beverage.
 sc=nt.nodes.new('ShaderNodeVolumeScatter');sc.inputs['Color'].default_value=(.8,.31,.10,1);sc.inputs['Density'].default_value=.035;sc.inputs['Anisotropy'].default_value=.35
 add=nt.nodes.new('ShaderNodeAddShader');nt.links.new(absorption.outputs[0],add.inputs[0]);nt.links.new(sc.outputs[0],add.inputs[1]);nt.links.new(add.outputs[0],nt.nodes['Material Output'].inputs['Volume'])
 scene.objects['Back transmission'].data.energy=110
 scene.objects['Back transmission'].data.color=(1,.83,.64)
 scene.objects['Left tall softbox'].data.energy=44
 scene.objects['Right strip'].data.energy=36
 im=bpy.data.materials['Irregular wet ice'];nodes=im.node_tree.nodes;links=im.node_tree.links
 for n in nodes:
  if n.type=='VALUE':n.outputs[0].default_value=1
 dry=nodes.get('Principled BSDF');output=nodes['Material Output']
 # Treat wet ice separately: low-index-contrast boundary with subdued
 # surface normals. Compare to an optically neutral proxy, not a claim of
 # exact nested-dielectric path tracing.
 geom=nodes.new('ShaderNodeNewGeometry');sep=nodes.new('ShaderNodeSeparateXYZ');links.new(geom.outputs['Position'],sep.inputs[0])
 mask=nodes.new('ShaderNodeMapRange');mask.inputs['From Min'].default_value=1.065;mask.inputs['From Max'].default_value=1.102;mask.inputs['To Min'].default_value=1;mask.inputs['To Max'].default_value=0;links.new(sep.outputs['Z'],mask.inputs[0])
 wet=nodes.new('ShaderNodeBsdfGlass');wet.inputs['Color'].default_value=(.995,.995,.995,1);wet.inputs['IOR'].default_value=1.023;wet.inputs['Roughness'].default_value=.028
 transparent=nodes.new('ShaderNodeBsdfTransparent')
 blend=nodes.new('ShaderNodeMixShader');links.new(wet.outputs[0],blend.inputs[1]);links.new(transparent.outputs[0],blend.inputs[2])
 final=nodes.new('ShaderNodeMixShader');links.new(mask.outputs[0],final.inputs[0]);links.new(dry.outputs[0],final.inputs[1]);links.new(blend.outputs[0],final.inputs[2]);links.new(final.outputs[0],output.inputs['Surface'])
 for label,factor in [('wet-interface',.15),('wet-neutral',.75)]:
  blend.inputs[0].default_value=factor;render(label+'.png')
 save('optical-studio.blend')
 (out/'optical-checks.json').write_text(json.dumps({'blender':bpy.app.version_string,'samples':128,'absorption_density':1.65,'variants':['wet-interface','wet-neutral'],'static_fill_only':True,'approximate_ice_interface':True,'bubbles_hidden':True},indent=2))
def lathe_proxy():
 # Thick collision shell: inner surface closely follows the visual highball.
 # This is intentionally thicker externally than the glass render mesh to
 # reduce voxel leakage at a feasibility resolution.
 prof=[(0,.003),(.045,.003),(.045,.1325),(.034,.1325),(.0335,.064),(.0321,.024),(.0294,.012), (0,.011)]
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
 proxy=lathe_proxy()
 for o in [proxy,*ice]:
  active(o);m=o.modifiers.new('Liquid collision','FLUID');m.fluid_type='EFFECTOR';bpy.context.view_layer.update();m.effector_settings.surface_distance=.5
 proxy.hide_render=True
 glass.hide_render=True
 scene.gravity=(0,0,-9.81);scene.render.fps=30;scene.frame_start=1;scene.frame_end=36
 bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16,radius=.0042,location=(-.014,0,.191))
 emitter=bpy.context.object;emitter.name='Validated inlet source'
 f=emitter.modifiers.new('Liquid inflow','FLUID');f.fluid_type='FLOW';bpy.context.view_layer.update();s=f.flow_settings;s.flow_type='LIQUID';s.flow_behavior='INFLOW';s.use_initial_velocity=True;s.velocity_coord=(.4,0,-.65)
 s.use_inflow=True;s.keyframe_insert(data_path='use_inflow',frame=1);s.keyframe_insert(data_path='use_inflow',frame=25);s.use_inflow=False;s.keyframe_insert(data_path='use_inflow',frame=26)
 emitter.hide_render=True
 bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,.110))
 domain=bpy.context.object;domain.name='Metre-scale liquid domain';domain.dimensions=(.108,.108,.220);active(domain);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 m=domain.modifiers.new('Mantaflow liquid domain','FLUID');m.fluid_type='DOMAIN';bpy.context.view_layer.update();ds=m.domain_settings
 ds.domain_type='LIQUID';ds.resolution_max=96;ds.cache_type='ALL';ds.cache_directory=str(out/'cache');ds.cache_frame_start=1;ds.cache_frame_end=36;ds.use_mesh=True;ds.mesh_scale=2;ds.timesteps_min=2;ds.timesteps_max=8
 ds.use_fractions=True;ds.surface_tension=.25
 scene.frame_set(1);active(domain);save('fluid-smoke.blend')
 result=bpy.ops.fluid.bake_all()
 if 'FINISHED' not in result:raise RuntimeError('Bake did not finish: '+str(result))
 # Inspect cached evaluated geometry; no volume claim without measuring
 # leakage and delivered flux over the full sequence.
 counts={}
 for frame in [3,10,18,25,30,36]:
  scene.frame_set(frame);bpy.context.view_layer.update();ev=domain.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh()
  world=[ev.matrix_world@v.co for v in me.vertices]
  bm=bmesh.new();bm.from_mesh(me);closed=bool(bm.faces) and all(e.is_manifold for e in bm.edges)
  volume=abs(bm.calc_volume(signed=True))*1e6 if closed else None;bm.free()
  below=[v for v in world if v.z<.130 and v.z>.012]
  outside=[v for v in below if v.xy.length>.035]
  counts[str(frame)]={'vertices':len(me.vertices),'faces':len(me.polygons),'closed_mesh':closed,'estimated_mesh_volume_ml':volume,'vertices_below_rim':len(below),'sampled_vertices_outside_inner_radius':len(outside),'bounds_m':[[min(v[i] for v in world) for i in range(3)],[max(v[i] for v in world) for i in range(3)]] if world else None}
  ev.to_mesh_clear()
 files=list((out/'cache'/'mesh').glob('*'))
 assert len(files)>0,'No liquid mesh cache generated'
 assert any(v['vertices']>8 for v in counts.values()),counts
 (out/'fluid-checks.json').write_text(json.dumps({'blender':bpy.app.version_string,'frames':36,'fps':30,'resolution':96,'domain_metres':[.108,.108,.220],'mesh_cache_files':len(files),'mesh_counts':counts,'inflow_speed_m_s':[.4,0,-.65],'static_ice':True,'short_feasibility_test':True,'limitations':['Thickened collider shell','No measured mass conservation or leakage yet','Static ice','No final materials or website playback']},indent=2))
 save('fluid-smoke.blend')
if a.mode=='optics':optics()
else:bake()

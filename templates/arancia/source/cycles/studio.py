"""ARANCIA A05.3.1: physically based still benchmarks, not a fluid bake.
Run: blender -b -t 4 --python studio.py -- --out /tmp/arancia-cycles --size 640 --samples 48
Lengths use 1 Blender unit = 100 mm. Camera looks from negative Y.
"""
import bpy,bmesh,math,random,argparse,sys,json,ast
from mathutils import Vector
from pathlib import Path

p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--size',type=int,default=640);p.add_argument('--samples',type=int,default=96);p.add_argument('--denoise',action='store_true')
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.device='CPU';scene.cycles.samples=a.samples;scene.cycles.use_denoising=a.denoise
scene.cycles.max_bounces=16;scene.cycles.transmission_bounces=12;scene.cycles.glossy_bounces=8;scene.cycles.transparent_max_bounces=12
scene.render.resolution_x=a.size;scene.render.resolution_y=a.size;scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB'
scene.view_settings.view_transform='AgX'
scene.world=bpy.data.worlds.new('Dark studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.12,.075,.065,1);scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.25

def mat(name,color,rough=.15,trans=0,ior=1.45):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough;b.inputs['Transmission Weight'].default_value=trans;b.inputs['IOR'].default_value=ior
 return m,b
def material(name,color,rough=.15,trans=0,ior=1.45):return mat(name,color,rough,trans,ior)[0]
glass=material('Clear highball | soda lime',(.99,.995,1),.025,1,1.46)
ice,b=mat('Irregular wet ice',(.98,.99,1),.065,1,1.309)
nt=ice.node_tree; n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=8;n.inputs['Detail'].default_value=3
r=nt.nodes.new('ShaderNodeMapRange');r.inputs['To Min'].default_value=.025;r.inputs['To Max'].default_value=.145;nt.links.new(n.outputs['Fac'],r.inputs['Value']);nt.links.new(r.outputs[0],b.inputs['Roughness'])
n2=nt.nodes.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=38;n2.inputs['Detail'].default_value=3
bump=nt.nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.15;bump.inputs['Distance'].default_value=.009;nt.links.new(n2.outputs['Fac'],bump.inputs['Height']);nt.links.new(bump.outputs['Normal'],b.inputs['Normal'])
juice,b=mat('Blood orange | transmissive liquid',(.98,.65,.36),.035,1,1.34)
nt=juice.node_tree;absorb=nt.nodes.new('ShaderNodeVolumeAbsorption');absorb.inputs['Color'].default_value=(.83,.13,.026,1);absorb.inputs['Density'].default_value=3.3;nt.links.new(absorb.outputs['Volume'],nt.nodes['Material Output'].inputs['Volume'])
floor=material('Burgundy lacquer',(.095,.008,.013),.31)

def mesh(name,verts,faces,material=None):
 m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o)
 if material:o.data.materials.append(material)
 return o
def normals(o):
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
def lathe(name,profile,material,N=128):
 # Axis points use single vertices, so the bottom and liquid caps are watertight.
 vs=[];rings=[]
 for r,z in profile:
  if r==0:rings.append([len(vs)]);vs.append((0,0,z))
  else:
   rings.append(list(range(len(vs),len(vs)+N)));vs.extend((r*math.cos(2*math.pi*i/N),r*math.sin(2*math.pi*i/N),z) for i in range(N))
 fs=[]
 for a,b in zip(rings,rings[1:]):
  for i in range(N):
   j=(i+1)%N
   if len(a)==1:fs.append((a[0],b[j],b[i]))
   elif len(b)==1:fs.append((a[i],a[j],b[0]))
   else:fs.append((a[i],a[j],b[j],b[i]))
 o=mesh(name,vs,fs,material);normals(o)
 for f in o.data.polygons:f.use_smooth=True
 return o
# Thick foot, curved inner base, thin polished rolled rim; closed glass shell.
g=lathe('Highball hollow shell',[(0,0),(.315,0),(.337,.009),(.346,.028),(.350,.065),(.354,.095),(.361,.23),(.368,.62),(.371,1.18),(.370,1.295),(.368,1.315),(.362,1.324),(.350,1.325),(.343,1.319),(.339,1.306),(.338,1.285),(.335,.64),(.321,.24),(.310,.144),(.294,.119),(.265,.110),(0,.110)],glass)
# Reuse the calibrated irregular silhouettes; depth remains inferred, not measured.
src=Path(__file__).resolve().parent.parent/'calibrate-glass.py';tree=ast.parse(src.read_text())
ICE=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='ICE' for t in n.targets))
scale=66/.91;aspect=1503/665;height=(.885-.137)*scale*aspect
ice_objs=[]
for name,z0,d,poly in ICE:
 xy=[((u-.5)*scale,(.885-v)*scale*aspect) for u,v in poly];cx=sum(x for x,z in xy)/len(xy);cz=sum(z for x,z in xy)/len(xy);verts=[]
 for frac,shrink in [(-1,.48),(-.58,.87),(0,1),(.58,.87),(1,.48)]:
  for x,z in xy:
   x=cx+(x-cx)*shrink;z=cz+(z-cz)*shrink
   # A small radial inset prevents the earlier collider-wall intersection.
   radius=30.7+(32.4-30.7)*max(0,min(1,z/height));lim=math.sqrt(max(0,radius**2-x*x))
   depth=z0+frac*d
   if z<=height:depth=max(-lim,min(lim,depth))
   verts.append((x*.01,-depth*.01,z*.01+.112))
 bm=bmesh.new();points=[bm.verts.new(v) for v in verts];bm.verts.ensure_lookup_table();res=bmesh.ops.convex_hull(bm,input=points,use_existing_faces=False)
 for v in list(bm.verts):
  if not v.link_faces:bm.verts.remove(v)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));m=bpy.data.meshes.new('ice '+name);bm.to_mesh(m);bm.free();o=bpy.data.objects.new('Ice | '+name,m);scene.collection.objects.link(o);o.data.materials.append(ice)
 # Rounded corners, without smoothing away the individual silhouette.
 bev=o.modifiers.new('Melted edges','BEVEL');bev.width=.018;bev.segments=3;bev.limit_method='ANGLE';bev.angle_limit=.20
 for face in m.polygons:face.use_smooth=True
 ice_objs.append(o)
# The filled benchmark is a static authored target, not a simulation result.
# Separate a water-air interface and a closed volume; small air gap to glass is
# a known benchmark approximation to be replaced by interface-aware geometry.
liquid=lathe('Filled benchmark | static liquid volume',[(0,.113),(.297,.113),(.307,.15),(.318,.29),(.330,.97),(.331,1.105),(.329,1.110),(.315,1.104),(.28,1.097),(0,1.097)],juice)
# Subtract the actual rounded ice geometry from liquid to avoid overlapping
# absorbing volumes. A gap at interfaces remains an optical approximation.
bpy.context.view_layer.objects.active=liquid;liquid.select_set(True)
for o in ice_objs:
 mod=liquid.modifiers.new('Ice exclusion '+o.name,'BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=o
 bpy.context.view_layer.objects.active=liquid
 bpy.ops.object.modifier_apply(modifier=mod.name)
liquid.select_set(False)
# Set: single large burgundy floor; distant dark wall with a subtle red glow.
bpy.ops.mesh.primitive_plane_add(size=200);bpy.context.object.name='Studio floor';bpy.context.object.data.materials.append(floor)
def area(name,loc,target,power,color,size,sy=None):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='RECTANGLE';d.size=size;d.size_y=sy or size;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
 return o
area('Left tall softbox',(-2,-1.1,2.0),(0,0,.75),95,(1,.91,.81),.7,2.2)
area('Right strip',(1.8,-.25,1.65),(0,0,.8),75,(.84,.91,1),.42,2.0)
area('Back transmission',(0,1.7,1.4),(0,0,.55),120,(1,.53,.24),1.25,1.8)
area('Top white softbox',(.2,-.15,3.3),(0,0,.6),65,(1,.98,.93),1.5,.9)
area('Red set wash',(-1.2,2.0,2.8),(0,2,0),150,(1,.16,.11),3,3)
# A tiny amount of test carbonation in the filled state, hidden in empty.
bubble=material('Air bubbles',(.99,.995,1),.025,1,1.0)
random.seed(71);bubbles=[]
for i in range(72):
 angle=random.uniform(0,math.tau);r=random.uniform(.29,.315);z=random.uniform(.19,1.085);rad=random.uniform(.002,.005)
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=rad,location=(r*math.cos(angle),r*math.sin(angle),z))
 o=bpy.context.object;o.name='Benchmark bubble';o.data.materials.append(bubble);bubbles.append(o)
 # Bubbles are decorative optical targets, not solved gas dynamics.
cam_data=bpy.data.cameras.new('Product camera');cam=bpy.data.objects.new('Product camera',cam_data);scene.collection.objects.link(cam);cam.location=(.12,-4.7,1.48);cam.rotation_euler=(Vector((0,0,.79))-cam.location).to_track_quat('-Z','Y').to_euler();cam_data.lens=77;scene.camera=cam
scene.render.film_transparent=False
meta={'blender':bpy.app.version_string,'engine':scene.render.engine,'samples':a.samples,'denoise':a.denoise,'size':a.size,'ice_meshes':len(ice_objs),'benchmark_only':True,'known_limitations':['Ice depth inferred from 2D outlines','Static authored liquid height','Approximate dielectric interfaces','Decorative bubbles','No can or fluid simulation yet']}
bpy.ops.wm.save_as_mainfile(filepath=str(out/'studio.blend'))
(out/'benchmark.json').write_text(json.dumps(meta,indent=2)+'\n')
for name,filled in [('empty',False),('filled',True)]:
 liquid.hide_render=not filled
 for o in bubbles:o.hide_render=not filled
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'studio.blend'))
(out/'benchmark.json').write_text(json.dumps(meta,indent=2)+'\n')

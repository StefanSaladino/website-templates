"""Native ARANCIA can geometry and nozzle rig for Cycles.
Uses existing rossa.webp front product photograph, not an invented label.
Run standalone against a benchmark .blend:
 blender -b studio.blend --python can.py -- --out can-test.blend
No motion or fluid bake is performed by this script.
"""
import bpy,bmesh,math,sys,argparse
from pathlib import Path
from mathutils import Vector,Quaternion

HEIGHT=1.35
S=HEIGHT/1.028
# Source renderer's longitudinal profile, image coordinates point down.
PROFILE=[(-.517,-.017,.025),(-.514,-.081,.084),(-.507,-.139,.143),(-.5,-.162,.164),(-.494,-.167,.169),(-.48,-.167,.169),(-.476,-.163,.165),(-.464,-.167,.168),(-.438,-.18,.182),(-.424,-.183,.184),(-.4,-.183,.184),(.42,-.188,.187),(.456,-.188,.187),(.466,-.185,.184),(.48,-.177,.176),(.495,-.169,.168),(.50,-.165,.161),(.505,-.143,.132),(.51,-.074,.066),(.511,-.04,.021)]
NOZZLE=Vector((0,-.108,HEIGHT+.009))
def surface(name,color,metal=0,rough=.25):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
 b.inputs['Base Color'].default_value=(*color,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
 return m
def label_material(image_path):
 m=surface('ARANCIA original projected front',(.37,.036,.014),.14,.27)
 nt=m.node_tree;b=nt.nodes.get('Principled BSDF')
 tex=nt.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(str(image_path),check_existing=True);tex.extension='EXTEND';tex.image.pack()
 uv=nt.nodes.new('ShaderNodeUVMap');uv.uv_map='OriginalPhoto';nt.links.new(uv.outputs['UV'],tex.inputs['Vector'])
 wt=nt.nodes.new('ShaderNodeUVMap');wt.uv_map='FrontCoverage'
 sep=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(wt.outputs['UV'],sep.inputs[0])
 mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX';mix.inputs[1].default_value=(.37,.036,.014,1)
 nt.links.new(sep.outputs['X'],mix.inputs[0]);nt.links.new(tex.outputs['Color'],mix.inputs[2]);nt.links.new(mix.outputs['Color'],b.inputs['Base Color'])
 return m

def make_can(image_path):
 scene=bpy.context.scene
 root=bpy.data.objects.new('ARANCIA | rigid can rig',None);scene.collection.objects.link(root)
 aluminum=surface('Brushed aluminum',(.66,.69,.72),.92,.22)
 label=label_material(image_path)
 def parent(o,material):
  o.parent=root;o.data.materials.append(material);return o
 N=128;vs=[];faces=[]
 for y,l,r in PROFILE:
  radius=(r-l)*.5*S;z=(.511-y)*S
  for k in range(N):
   ang=math.tau*k/N
   vs.append((radius*math.sin(ang),-radius*math.cos(ang),z))
 for j in range(len(PROFILE)-1):
  for k in range(N):
   a=j*N+k;b=j*N+(k+1)%N;faces.append((a,b,b+N,a+N))
 faces.extend([tuple(reversed(range(N))),tuple(range((len(PROFILE)-1)*N,len(PROFILE)*N))])
 m=bpy.data.meshes.new('Original can longitudinal profile');m.from_pydata(vs,[],faces);m.update()
 o=bpy.data.objects.new('Can shell',m);scene.collection.objects.link(o);parent(o,label);o.data.materials.append(aluminum)
 bm=bmesh.new();bm.from_mesh(m);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(m);bm.free()
 uv=m.uv_layers.new(name='OriginalPhoto');weight=m.uv_layers.new(name='FrontCoverage')
 co=math.cos(.115);si=math.sin(.115)
 for f in m.polygons:
  f.use_smooth=len(f.vertices)==4
  if all(v//N in (0,1,2,3,4,5,6,7) for v in f.vertices) or all(v//N>=14 for v in f.vertices):f.material_index=1
  for li in f.loop_indices:
   vi=m.loops[li].vertex_index;j,k=divmod(vi,N);y,l,r=PROFILE[j]
   theta=math.tau*k/N;front=math.cos(theta);v=math.sin(theta)
   x=.5*(l+r+v*(r-l));u0=co*x-si*y;v0=si*x+co*y
   uv.data[li].uv=((512+(u0-.005)*1204.706)/1024,1-(727+v0*1204.706)/1536)
   w=max(0,min(1,(front-.12)/.30));w=w*w*(3-2*w)
   weight.data[li].uv=(w,0)
 # Machined lid with true elliptical opening. Body is intentionally not a
 # hollow fluid reservoir yet; a later bake uses a separate inlet collider.
 bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.217,depth=.018,location=(0,0,HEIGHT))
 lid=bpy.context.object;lid.name='Lid with open aperture'
 bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=1,depth=.1,location=(NOZZLE.x,NOZZLE.y,HEIGHT))
 cut=bpy.context.object;cut.scale=(.072,.088,1)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bpy.context.view_layer.objects.active=lid
 mod=lid.modifiers.new('Pour aperture','BOOLEAN');mod.operation='DIFFERENCE';mod.solver='EXACT';mod.object=cut;bpy.ops.object.modifier_apply(modifier=mod.name)
 bpy.data.objects.remove(cut,do_unlink=True);parent(lid,aluminum)
 for z,r,minor in [(HEIGHT+.005,.220,.011),(.019,.213,.010)]:
  bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=12,location=(0,0,z),major_radius=r,minor_radius=minor)
  ring=bpy.context.object;ring.name='Rolled aluminum seam';parent(ring,aluminum)
 # Raised pull-tab ring; does not obstruct the pour aperture.
 bpy.ops.mesh.primitive_torus_add(major_segments=48,minor_segments=12,location=(0,.068,HEIGHT+.018),major_radius=.054,minor_radius=.010)
 tab=bpy.context.object;tab.name='Pull tab';tab.scale=(.70,1.18,.65);parent(tab,aluminum)
 nozzle=bpy.data.objects.new('Pour aperture | world-space inlet',None);scene.collection.objects.link(nozzle);nozzle.parent=root;nozzle.location=NOZZLE;nozzle.empty_display_type='ARROWS';nozzle.empty_display_size=.06
 return root,nozzle

def aim_nozzle(root,world_point,tilt_degrees):
 # Rigid pose about actual aperture. No independent artwork scaling.
 root.rotation_mode='QUATERNION'
 root.rotation_quaternion=Quaternion((0,1,0),math.radians(tilt_degrees))
 root.location=Vector(world_point)-root.rotation_quaternion@NOZZLE
 bpy.context.view_layer.update()
 return root.matrix_world@NOZZLE

if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--render');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
 image=Path(__file__).resolve().parents[2]/'rossa.webp'
 root,nozzle=make_can(image);goal=Vector((-.14,0,1.96));actual=aim_nozzle(root,goal,116)
 assert (actual-goal).length<1e-5
 print('Nozzle alignment error (scene units):',(actual-goal).length)
 bpy.ops.wm.save_as_mainfile(filepath=str(Path(a.out).resolve()))
 if a.render:
  scene=bpy.context.scene;scene.render.filepath=str(Path(a.render).resolve());bpy.ops.render.render(write_still=True)

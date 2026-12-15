"""A05.3.3: shared-scene can and gravity-only inlet trajectory validation.
This is a still/geometry test, not a simulated liquid stream or fluid bake.
"""
import bpy,sys,math,json,argparse
from pathlib import Path
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view
sys.path.insert(0,str(Path(__file__).resolve().parent/'cycles'))
from can import make_can,aim_nozzle,NOZZLE

p=argparse.ArgumentParser()
p.add_argument('--out',required=True)
p.add_argument('--samples',type=int,default=96)
a=p.parse_args(sys.argv[sys.argv.index('--')+1:]);out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene;scene.cycles.samples=a.samples
scene.render.resolution_x=768;scene.render.resolution_y=768
# Isolate the can and geometry from the not-yet-approved filled optical models.
ice=[o for o in scene.objects if o.name.startswith('Ice | ')]
assert len(ice)==6
for o in scene.objects:
 if o.name.startswith(('Filled benchmark','Benchmark bubble','Optical cavity')):o.hide_render=True
mat=bpy.data.materials.get('Irregular wet ice')
if mat and mat.use_nodes:
 for n in mat.node_tree.nodes:
  if n.type=='VALUE':n.outputs[0].default_value=0
root,nozzle=make_can(Path(__file__).resolve().parent.parent/'rossa.webp')
cam=scene.camera;cam.location=(-.48,-5.8,1.93)
cam.rotation_euler=(Vector((-.46,0,1.06))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=58
def bounds(objects):
 bpy.context.view_layer.update()
 deps=bpy.context.evaluated_depsgraph_get()
 pts=[]
 for o in objects:
  ev=o.evaluated_get(deps)
  for v in ev.bound_box:
   q=world_to_camera_view(scene,cam,ev.matrix_world@Vector(v))
   if q.z<=0:raise RuntimeError('Object behind camera')
   pts.append(q)
 return [min(q.x for q in pts),min(q.y for q in pts),max(q.x for q in pts),max(q.y for q in pts)]
def render(name):
 b=bounds([o for o in root.children if o.type=='MESH']+[scene.objects['Highball hollow shell']]+ice)
 assert min(b[:2])>.015 and max(b[2:])<.985,(name,b)
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
 return b
# Upright study: label reads from the original front; camera never exposes rear.
root.rotation_mode='QUATERNION';root.rotation_quaternion=Quaternion((0,1,0),0);root.location=(-.74,0,.012)
b0=render('can-upright')
# Search a small plausible inlet neighborhood. 1 unit=100 mm; gravity=98.1 units/s^2.
# Raycast the evaluated rounded meshes along each trajectory, including substeps.
deps=bpy.context.evaluated_depsgraph_get()
trees=[(o,BVHTree.FromObject(o,deps)) for o in ice]
def trace(start,vel):
 prev=start.copy();dt=.001
 for i in range(1,501):
  t=i*dt;q=start+vel*t+Vector((0,0,-49.05*t*t));delta=q-prev
  best=None
  for o,bvh in trees:
   # BVH object space; all current ice transforms are identity, but explicitly transform.
   inv=o.matrix_world.inverted();origin=inv@prev;dv=inv.to_3x3()@delta
   loc,n,idx,dist=bvh.ray_cast(origin,dv.normalized(),dv.length)
   if loc is not None:
    pt=o.matrix_world@loc;dd=(pt-prev).length
    if best is None or dd<best[0]:best=(dd,o.name,pt,t)
  if best:return best[1:]
  if q.z<.12 or q.xy.length>.45:return None
  prev=q
 return None
trials=[]
for x in (-.14,-.10,-.06,0,.06,.10):
 for y in (-.16,-.11,-.06,0):
  for vx in (1.5,2.5,3.1,4.0):
   start=Vector((x,y,1.91));vel=Vector((vx,0,-6.5));hit=trace(start,vel)
   if hit and hit[0]=='Ice | upper':
    name,pt,t=hit;score=(pt.z-1.2)*4-abs(x+.14)*2-abs(y+.06)-abs(vx-3.1)*.03
    trials.append((score,start,vel,pt,t))
assert trials,'No upper ice impact candidate'
_,goal,vel,hit,t=max(trials,key=lambda x:x[0])
actual=aim_nozzle(root,goal,116);err=(actual-goal).length
assert err<1e-5,err
# Check that can shell, lid and seams do not enter glass or ice bounds. This
# is a conservative sampled vertex test, not a continuous collision proof.
deps=bpy.context.evaluated_depsgraph_get();checks=0;min_z=999
for o in root.children:
 if o.type!='MESH':continue
 ev=o.evaluated_get(deps)
 for v in ev.data.vertices:
  q=ev.matrix_world@v.co;checks+=1;min_z=min(min_z,q.z)
  assert not (q.xy.length<.373 and 0<q.z<1.325),('can/glass overlap',o.name,list(q))
b1=render('can-pour-pose')
meta={'benchmark_only':True,'no_fluid_rendered':True,'blender':bpy.app.version_string,'nozzle_world_units':list(actual),'alignment_error_mm':err*100,'launch_velocity_mm_s':[x*100 for x in vel],'predicted_first_ice':'upper','predicted_contact_mm':[x*100 for x in hit],'flight_time_s':t,'upper_ice_candidates':len(trials),'sampled_can_vertices':checks,'minimum_can_z_mm':min_z*100,'normalized_camera_bounds':{'upright':b0,'pour':b1},'limitations':['Static poses only','Ballistic point path, not finite liquid jet','No solved fluid or splash','Prelit front photograph on label','No complete can reservoir','Optical benchmark approval pending']}
(out/'can-checks.json').write_text(json.dumps(meta,indent=2)+'\n')
bpy.ops.wm.save_as_mainfile(filepath=str(out/'can-studio.blend'))

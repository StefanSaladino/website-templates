"""A05.3.4d: diagnose and reduce the broad white reflection in wet glass stills.
Uses the previous physical studio and static fill. Not a pour simulation.
"""
import bpy,sys,argparse,json
from mathutils import Vector
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--out',required=True);p.add_argument('--no-denoise',action='store_true');a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
scene.cycles.use_denoising=not a.no_denoise
scene.cycles.samples=96 if not a.no_denoise else 128
scene.render.resolution_x=768;scene.render.resolution_y=768;scene.render.resolution_percentage=100
def light(name,location,target,energy,color,width,height):
 o=scene.objects[name];o.location=location;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.energy=energy;o.data.color=color;o.data.shape='RECTANGLE';o.data.size=width;o.data.size_y=height
# Replace the large frontal/through-glass rectangles with narrow off-axis strips.
light('Left tall softbox',(-2.4,-.65,1.8),(0,0,.8),32,(1,.93,.86),.24,2.3)
light('Right strip',(2.2,.30,1.55),(0,0,.78),23,(.88,.94,1),.18,1.8)
light('Back transmission',(1.4,1.8,1.8),(0,0,.75),34,(1,.62,.27),.26,1.4)
light('Top white softbox',(.4,.15,3.7),(0,0,.55),18,(1,.95,.9),.65,.70)
light('Red set wash',(-1.8,2.6,2.5),(0,3,0),52,(1,.19,.12),3,3)
floor=bpy.data.materials['Burgundy lacquer'].node_tree.nodes.get('Principled BSDF')
floor.inputs['Roughness'].default_value=.59
floor.inputs['Base Color'].default_value=(.078,.010,.014,1)
glass=bpy.data.materials['Clear highball | soda lime'].node_tree.nodes.get('Principled BSDF')
glass.inputs['Roughness'].default_value=.035
juice=bpy.data.materials['Blood orange | transmissive liquid'].node_tree
absorb=next(n for n in juice.nodes if n.type=='VOLUME_ABSORPTION')
scatter=next(n for n in juice.nodes if n.type=='VOLUME_SCATTER')
absorb.inputs['Color'].default_value=(.94,.31,.075,1)
# Two visual hypotheses: clear sparkling liquid versus mildly pulpy juice.
# No measured spectral data; these coefficients are scene-scale art direction.
for name,ad,sd in [('clear-strip',1.3,.08),('juice-strip',1.5,.42)]:
 absorb.inputs['Density'].default_value=ad;scatter.inputs['Density'].default_value=sd
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'strip-studio.blend'))
(out/'lighting-checks.json').write_text(json.dumps({'blender':bpy.app.version_string,'samples':scene.cycles.samples,'denoising':scene.cycles.use_denoising,'variants':['clear-strip','juice-strip'],'static_fill':True,'physical_optics_approximation':True,'visual_approval':False},indent=2))

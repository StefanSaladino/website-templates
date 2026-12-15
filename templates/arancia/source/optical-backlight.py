"""A05.3.4h: separate transmitted light from the burgundy set.
Static look development only. The transmission-only light card is a deliberate
cinematography approximation, not a measured material or physically exact set.
"""
import bpy,sys,argparse,json,math
from pathlib import Path
from mathutils import Vector
p=argparse.ArgumentParser();p.add_argument('--out',required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene;scene.cycles.use_denoising=True;scene.cycles.samples=96
scene.cycles.max_bounces=40;scene.cycles.transmission_bounces=32
scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.view_settings.exposure=.25
# Keep the slim specular highlights; lift exposed ice with a broad, low-power
# overhead source and place a controlled diffuse source behind the vessel.
scene.objects['Top white softbox'].data.energy=34
scene.objects['Left tall softbox'].data.energy=38
scene.objects['Right strip'].data.energy=30
scene.objects['Back transmission'].data.energy=42
scene.objects['Back transmission'].data.color=(1,.84,.70)
# Gradient emission card visible through transmission rays only; never replaces
# the liquid silhouette or draws a fake liquid surface.
verts=[(-.49,1.10,.10),(.49,1.10,.10),(.49,1.10,1.45),(-.49,1.10,1.45)]
me=bpy.data.meshes.new('Transmission light card');me.from_pydata(verts,[],[(0,1,2,3)]);me.update()
card=bpy.data.objects.new('Transmission-only gradient card',me);scene.collection.objects.link(card)
card.visible_camera=False;card.visible_diffuse=False;card.visible_glossy=False;card.visible_shadow=False;card.visible_volume_scatter=False;card.visible_transmission=True
m=bpy.data.materials.new('Warm gradient backlight');m.use_nodes=True;n=m.node_tree.nodes;n.clear();l=m.node_tree.links
uv=n.new('ShaderNodeTexCoord');sep=n.new('ShaderNodeSeparateXYZ');l.new(uv.outputs['Generated'],sep.inputs[0])
ramp=n.new('ShaderNodeValToRGB');ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
for i,(pos,c) in enumerate([(0,(.16,.032,.012,1)),(.24,(.70,.38,.13,1)),(.62,(1,.78,.51,1)),(1,(.30,.11,.035,1))]):
 el=ramp.color_ramp.elements[0] if i==0 else ramp.color_ramp.elements.new(pos);el.position=pos;el.color=c
l.new(sep.outputs['Z'],ramp.inputs[0]);em=n.new('ShaderNodeEmission');l.new(ramp.outputs['Color'],em.inputs['Color']);op=n.new('ShaderNodeOutputMaterial');l.new(em.outputs[0],op.inputs['Surface']);me.materials.append(m)
juice=bpy.data.materials['Blood orange | transmissive liquid'].node_tree
absorb=next(n for n in juice.nodes if n.type=='VOLUME_ABSORPTION');scatter=next(n for n in juice.nodes if n.type=='VOLUME_SCATTER')
# Physically based absorption remains; small tint on the dielectric surface
# is tested as an art-directed approximation.
bsdf=juice.nodes.get('Principled BSDF')
absorb.inputs['Color'].default_value=(.91,.16,.035,1)
scatter.inputs['Color'].default_value=(.91,.31,.09,1)
for name,power,ad,sd,tint in [
 ('warm-clear',1.6,1.35,.09,(.995,.86,.74,1)),
 ('warm-juice',2.2,1.8,.25,(.995,.78,.57,1)),
 ('warm-juice-no-card',0,1.8,.25,(.995,.78,.57,1))]:
 card.hide_render=power==0;em.inputs['Strength'].default_value=power
 absorb.inputs['Density'].default_value=ad;scatter.inputs['Density'].default_value=sd
 bsdf.inputs['Base Color'].default_value=tint
 scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
# Restore the nominated variant for later inspection, not publication.
card.hide_render=False;em.inputs['Strength'].default_value=2.2
bpy.ops.wm.save_as_mainfile(filepath=str(out/'backlit-studio.blend'))
(out/'look-checks.json').write_text(json.dumps({'blender':bpy.app.version_string,'samples':96,'resolution':640,'variants':['warm-clear','warm-juice','warm-juice-no-card'],'static_fill':True,'transmission_only_card':True,'visual_approval':False},indent=2))

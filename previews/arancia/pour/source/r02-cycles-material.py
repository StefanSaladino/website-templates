"""R02 offline optics candidate. Run with Blender's Python.
Three matched glass studies, not a full can/jet render or solved fluid surface.
"""
import bpy, bmesh, json, math, sys
from mathutils import Vector, Matrix
from pathlib import Path

src,out=map(Path,sys.argv[sys.argv.index("--")+1:])
data=json.loads(src.read_text())
out.mkdir(parents=True,exist_ok=True)

def mesh(name, verts, faces, mat):
    m=bpy.data.meshes.new(name);m.from_pydata(verts,[],faces);m.update()
    ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob)
    if mat:ob.data.materials.append(mat)
    return ob

def dielectric(name,ior,roughness,transmission=(1,1,1),absorb=None,scatter=0):
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    n=mat.node_tree.nodes;n.clear();l=mat.node_tree.links
    output=n.new("ShaderNodeOutputMaterial")
    glass=n.new("ShaderNodeBsdfGlass");glass.distribution="BECKMANN"
    glass.inputs["Color"].default_value=(*transmission,1)
    glass.inputs["Roughness"].default_value=roughness
    glass.inputs["IOR"].default_value=ior
    l.new(glass.outputs["BSDF"],output.inputs["Surface"])
    if absorb:
        vol=n.new("ShaderNodeVolumeAbsorption");vol.inputs["Color"].default_value=(*absorb[0],1);vol.inputs["Density"].default_value=absorb[1]
        if scatter:
            sc=n.new("ShaderNodeVolumeScatter");sc.inputs["Color"].default_value=(.89,.95,1,1);sc.inputs["Density"].default_value=scatter;sc.inputs["Anisotropy"].default_value=.15
            add=n.new("ShaderNodeAddShader");l.new(vol.outputs[0],add.inputs[0]);l.new(sc.outputs[0],add.inputs[1]);l.new(add.outputs[0],output.inputs["Volume"])
        else:l.new(vol.outputs[0],output.inputs["Volume"])
    return mat,glass

def surface(name,color,rough,metallic=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*color,1);p.inputs["Roughness"].default_value=rough;p.inputs["Metallic"].default_value=metallic
    return m

def lathe(name,profile,mat,n=160):
    # Closed meridian. Axis endpoints are represented by single vertices;
    # mesh normals are recalculated after construction to avoid inverted glass.
    v=[];rings=[]
    for r,z in profile:
        ring=[]
        for j in range(n if r>0 else 1):
            a=2*math.pi*j/n;ring.append(len(v));v.append((r*.001*math.cos(a),r*.001*math.sin(a),z*.001))
        rings.append(ring)
    faces=[]
    for a,b in zip(rings,rings[1:]):
        for j in range(n):
            if len(a)==1:faces.append((a[0],b[(j+1)%n],b[j]))
            elif len(b)==1:faces.append((a[j],a[(j+1)%n],b[0]))
            else:faces.append((a[j],a[(j+1)%n],b[(j+1)%n],b[j]))
    ob=mesh(name,v,faces,mat)
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
    for p in ob.data.polygons:p.use_smooth=True
    return ob

def cube_ice(body,c,R,mat):
    # Physics local hulls preserve identity; render mesh receives small bevels.
    verts=[(x*.001,-y*.001,z*.001) for x,y,z in body["vertices_mm"]]
    faces=[tuple(reversed(f)) for f in body["faces"]]
    ob=mesh(body["name"],verts,faces,mat)
    bm=bmesh.new();bm.from_mesh(ob.data)
    # Join coplanar triangles before beveling the actual crystal edges.
    bmesh.ops.dissolve_limit(bm,angle_limit=.025,verts=list(bm.verts),edges=list(bm.edges))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
    bevel=ob.modifiers.new("Subtle rounded ice edges","BEVEL");bevel.width=.00165;bevel.segments=4;bevel.limit_method="ANGLE";bevel.angle_limit=.10
    P=Matrix.Diagonal((1,-1,1));M=P@Matrix(R)@P
    ob.rotation_euler=M.to_euler();ob.location=(c[0]*.001,-c[1]*.001,c[2]*.001)
    return ob

def light(name,position,power,size,colour,target=(0,0,.075),shape="DISK",size_y=None):
    d=bpy.data.lights.new(name,"AREA");d.energy=power;d.shape=shape;d.size=size;d.color=colour
    if shape=="RECTANGLE":d.size_y=size_y
    ob=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(ob);ob.location=position
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat("-Z","Y").to_euler()
    return ob

def scene(shot, augment=None, samples=320, prefix='cycles'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene;sc.render.engine="CYCLES";sc.cycles.device="CPU";sc.cycles.samples=samples;sc.cycles.use_denoising=False
    # Ubuntu Blender 4.0.2 was compiled without OpenImageDenoiser.
    # Use adaptive sampling without denoising for this comparison rather than
    # silently applying a post-process blur to the glass and ice details.
    sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.009
    sc.cycles.sample_clamp_indirect=3.0
    sc.cycles.max_bounces=24;sc.cycles.transmission_bounces=20;sc.cycles.glossy_bounces=8;sc.cycles.transparent_max_bounces=12;sc.cycles.volume_bounces=2
    sc.render.resolution_x=sc.render.resolution_y=512;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format="PNG";sc.render.image_settings.color_mode="RGB"
    sc.view_settings.view_transform="AgX";sc.view_settings.exposure=-.35
    world=bpy.data.worlds.new("Neutral low studio ambient");sc.world=world;world.use_nodes=True
    world.node_tree.nodes["Background"].inputs[0].default_value=(.33,.30,.29,1);world.node_tree.nodes["Background"].inputs[1].default_value=.10
    # Burgundy is deliberately shaded by real scene lights; grade not final.
    burg=surface("Burgundy lacquer",(.045,.0013,.0021),.50,0)
    stage_shader=burg.node_tree.nodes.get("Principled BSDF")
    stage_shader.inputs["Specular IOR Level"].default_value=.045
    stage_shader.inputs["Emission Color"].default_value=(.014,.0003,.00055,1)
    stage_shader.inputs["Emission Strength"].default_value=.25
    # Continuous cyclorama: no horizontal horizon dividing the product plate.
    profile=[(-2,0),(.18,0)]
    radius=.26
    for j in range(1,33):
        a=math.pi*.5*j/32
        profile.append((.18+radius*math.sin(a),radius*(1-math.cos(a))))
    profile.append((.18+radius,2))
    vs=[(x,y,z) for y,z in profile for x in [-2,2]]
    fs=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(profile)-1)]
    cyc=mesh("Seamless burgundy cyclorama",vs,fs,burg)
    for face in cyc.data.polygons:face.use_smooth=True
    glass,_=dielectric("Clear soda-lime glass",1.48,.028)
    ice,ice_surface=dielectric("Clear crystalline ice",1.31,.032,(.998,.999,1),((.96,.985,1),.25),.018)
    nodes=ice.node_tree.nodes;links=ice.node_tree.links
    noise=nodes.new("ShaderNodeTexNoise");noise.inputs["Scale"].default_value=19;noise.inputs["Detail"].default_value=3
    bump=nodes.new("ShaderNodeBump");bump.inputs["Strength"].default_value=.075;bump.inputs["Distance"].default_value=.00016
    links.new(noise.outputs["Fac"],bump.inputs["Height"]);links.new(bump.outputs["Normal"],ice_surface.inputs["Normal"])
    # Real closed hollow lathe with 14.85 mm thick foot and rounded rim.
    h=data["rim_mm"];base=data["foot_mm"]
    lathe("Hollow highball",[(0,0),(30.5,0),(32.1,.8),(32.7,2.0),(32.7,base),(34.4,h-1.3),(34.4,h-.45),(34.0,h),(33.45,h),(33,h-.55),(33,h-1.3),(31,base+1.3),(30.2,base+.3),(29.1,base),(0,base)],glass)
    # Optical proxy at the wet interface: the reconstructed meshes have
    # sub-millimetre air clearance, so an unmodified air/ice BSDF produces
    # exaggerated internal reflections below the waterline. Use the
    # relative-index approximation on submerged surfaces, smoothly blend
    # across a .8 mm wet band. Not a true nested dielectric solution.
    if shot["pooled_mm3"]>50:
        geo=nodes.new("ShaderNodeNewGeometry")
        sep=nodes.new("ShaderNodeSeparateXYZ")
        links.new(geo.outputs["Position"],sep.inputs[0])
        wet=nodes.new("ShaderNodeMapRange")
        wet.clamp=True
        wet.inputs["From Min"].default_value=(shot["level_mm"]-.4)*.001
        wet.inputs["From Max"].default_value=(shot["level_mm"]+.4)*.001
        wet.inputs["To Min"].default_value=1.055
        wet.inputs["To Max"].default_value=1.31
        links.new(sep.outputs["Z"],wet.inputs["Value"])
        links.new(wet.outputs["Result"],ice_surface.inputs["IOR"])
    ice_objects=[cube_ice(b,c,r,ice) for b,c,r in zip(data["bodies"],shot["centers_mm"],shot["rotations"])]
    # Read the closed mesh reconstructed from the actual cached level and
    # transformed collision hulls. Validate its volume before any render.
    if shot["pooled_mm3"]>50:
        liquid,_=dielectric("Blood orange absorbing liquid",1.335,.022,(1,.998,.99),((.99,.35,.035),25))
        # Weak forward scattering makes the orange volume readable under
        # transmitted studio light, without turning the beverage opaque.
        ln=liquid.node_tree.nodes;ll=liquid.node_tree.links
        absorb=next(n for n in ln if n.type=="VOLUME_ABSORPTION")
        output=next(n for n in ln if n.type=="OUTPUT_MATERIAL")
        scatter=ln.new("ShaderNodeVolumeScatter")
        scatter.inputs["Color"].default_value=(1,.41,.08,1)
        scatter.inputs["Density"].default_value=3.5
        scatter.inputs["Anisotropy"].default_value=.35
        add=ln.new("ShaderNodeAddShader")
        ll.new(absorb.outputs[0],add.inputs[0]);ll.new(scatter.outputs[0],add.inputs[1]);ll.new(add.outputs[0],output.inputs["Volume"])
        vertices=[];faces=[]
        for line in (src.parent/shot["liquid_mesh"]).read_text().splitlines():
            fields=line.split()
            if fields[0]=="v":vertices.append(tuple(map(float,fields[1:])))
            elif fields[0]=="f":faces.append(tuple(int(i)-1 for i in fields[1:]))
        drink=mesh("Cached liquid free volume",vertices,faces,liquid)
        bm=bmesh.new();bm.from_mesh(drink.data)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        assert all(e.is_manifold for e in bm.edges),"Liquid surface must be closed"
        vol=abs(bm.calc_volume(signed=True))*1e9
        assert abs(vol-shot["liquid_mesh_mm3"])/shot["liquid_mesh_mm3"]<.005
        bm.to_mesh(drink.data);bm.free()
        for face in drink.data.polygons:face.use_smooth=True
        print("R02 closed liquid volume mL:",vol/1000,flush=True)
    # Offset key and narrow edge strips; avoid broad white bars in front.
    light("Left edge strip",(-.27,-.035,.20),5.0,.035,(1,.94,.85),shape="RECTANGLE",size_y=.28)
    light("Right rear strip",(.23,.12,.19),5.0,.025,(.91,.96,1),shape="RECTANGLE",size_y=.23)
    light("Overhead softbox",(-.035,.035,.40),5,.22,(1,.97,.92))
    light("Transmission key",(-.055,.145,.105),4.0,.085,(1,.79,.48),target=(0,0,.068),shape="RECTANGLE",size_y=.13)
    light("Weak broad front fill",(.02,-.46,.14),.65,.26,(.95,.97,1))
    light("Warm backdrop pool",(-.12,.05,.10),1.25,.095,(1,.26,.11),target=(0,.43,.16))
    # Match R01 relative orthographic framing. The original 2.5D ray model
    # is not an exact physical projection; pitch is a documented approximation.
    gx,gy,zoom=shot["camera"];unit=.033/.145
    target=Vector(((gx-.28)*unit,0,(.455-gy)*unit))
    camera=bpy.data.cameras.new("R01 relative gate");camera.type="ORTHO";camera.ortho_scale=1.36*unit/zoom
    cam=bpy.data.objects.new("R01 relative gate",camera);bpy.context.collection.objects.link(cam)
    cam.location=target+Vector((0,-.85,.102));cam.rotation_euler=(target-cam.location).to_track_quat("-Z","Y").to_euler();sc.camera=cam
    if augment:augment(shot,sc,cam)
    sc.render.filepath=str(out/f"{prefix}-{shot['frame']}.png")
    bpy.ops.render.render(write_still=True)
    print("R02 rendered",shot["frame"],"level",shot["level_mm"],flush=True)
if __name__=="__main__":
    for shot in data["shots"]:scene(shot)
    print("R02 Blender version",bpy.app.version_string,flush=True)

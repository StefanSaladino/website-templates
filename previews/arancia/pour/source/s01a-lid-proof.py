"""ARANCIA S01A — real can lid asset proof (not a serving animation).

Blender offline, original Rossa frontal photograph and legacy can meridian.
The lid, rim, tab, rivet, and scored seal are explicit geometry. The three
states share a mesh, camera and lighting. Local geometry is an engineering
reconstruction from the existing renderer, not a manufacturer CAD drawing.
World handoff / nozzle registration belongs to S02/S03.
"""
from pathlib import Path
import bpy,bmesh,math,json,sys,hashlib
from mathutils import Vector

art,out=map(Path,sys.argv[sys.argv.index("--")+1:])
out.mkdir(parents=True,exist_ok=True)
# Derive local physical scale from the existing glass calibration and
# registered pour pose, NOT from the varying legacy screen camera scale.
U=.033/.145*.70
N=160
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine="CYCLES";sc.cycles.samples=96
sc.cycles.use_denoising=True
sc.cycles.max_bounces=12
sc.cycles.transmission_bounces=8
sc.render.image_settings.file_format="PNG"
sc.render.resolution_percentage=100
sc.view_settings.view_transform="AgX"
sc.view_settings.exposure=0
sc.world=bpy.data.worlds.new("Original warm studio reference")
sc.world.use_nodes=True
sc.world.node_tree.nodes["Background"].inputs[0].default_value=(.28,.25,.24,1)
sc.world.node_tree.nodes["Background"].inputs[1].default_value=.18

def mat(name,c,rough,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value=(*c,1)
    p.inputs["Roughness"].default_value=rough
    p.inputs["Metallic"].default_value=metal
    return m

def mesh(name,v,f,material,smooth=False,scale=True):
    m=bpy.data.meshes.new(name)
    m.from_pydata([tuple(U*q for q in p) if scale else tuple(p) for p in v],[],f)
    m.update()
    ob=bpy.data.objects.new(name,m);sc.collection.objects.link(ob)
    if material:m.materials.append(material)
    if smooth:
        for poly in m.polygons:poly.use_smooth=True
    return ob

def ring(name,profile,material):
    v=[(r*math.cos(math.tau*j/N),r*math.sin(math.tau*j/N),z)
       for r,z in profile for j in range(N)]
    f=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j)
       for i in range(len(profile)-1) for j in range(N)]
    ob=mesh(name,v,f,material,True)
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(ob.data);bm.free()
    return ob

silver=mat("Brushed aluminum",(.43,.40,.36),.27,.92)
dark=mat("Deep recessed inner wall",(.012,.008,.005),.32,.35)
red=mat("Unphotographed rear lacquer",(.19,.009,.008),.31,.45)
photo=mat("Actual Rossa can photograph",(.28,.04,.01),.30,.12)
p=photo.node_tree.nodes["Principled BSDF"]
tex=photo.node_tree.nodes.new("ShaderNodeTexImage")
tex.image=bpy.data.images.load(str(art.resolve()),check_existing=True)
assert tuple(tex.image.size)==(1024,1536),tuple(tex.image.size)
tex.extension="CLIP";photo.node_tree.links.new(tex.outputs["Color"],p.inputs["Base Color"])

# Exact legacy profile and projection from R02 full-scene diagnostic.
profile=[(-.517,.021),(-.514,.0825),(-.507,.141),(-.5,.163),(-.494,.168),(-.48,.168),(-.476,.164),(-.464,.1675),(-.438,.181),(-.424,.1835),(-.4,.1835),(.42,.1875),(.456,.1875),(.466,.1845),(.48,.1765),(.495,.1685),(.50,.163),(.505,.1375),(.51,.070),(.511,.0305)]
v=[(r*math.cos(math.tau*j/N),r*math.sin(math.tau*j/N),-y) for y,r in profile for j in range(N)]
f=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(len(profile)-1) for j in range(N)]
can=mesh("Legacy profile / original Rossa artwork",v,f,None,True)
for m in [photo,red,silver]:can.data.materials.append(m)
uv=can.data.uv_layers.new(name="Original photo projection")
for poly in can.data.polygons:
    mid=poly.center/U
    poly.material_index=0 if mid.y<=0 else (2 if abs(mid.z)>.44 else 1)
    for li in poly.loop_indices:
        x,_,z=v[can.data.loops[li].vertex_index];y=-z
        u=math.cos(.115)*x-math.sin(.115)*y
        vv=math.sin(.115)*x+math.cos(.115)*y
        uv.data[li].uv=((512+(u-.005)*1204.706)/1024,1-(727+vv*1204.706)/1536)

# Real rolled rim and recessed lid. Opening contour is inside the outer disk.
ring("Rolled top rim",[(.160,.482),(.167,.479),(.173,.484),(.175,.491),(.173,.499),(.168,.502),(.163,.499),(.160,.492),(.160,.482)],silver)
cx,rx,ry,outer,z=.096,.049,.047,.166,.489
lidv=[]
for i in range(N):
    a=math.tau*i/N;dx=rx*math.cos(a);dy=ry*math.sin(a)
    A=dx*dx+dy*dy;B=2*cx*dx;C=cx*cx-outer*outer
    t=(-B+math.sqrt(B*B-4*A*C))/(2*A)
    lidv.extend([(cx+dx,dy,z),(cx+t*dx,t*dy,z)])
lidf=[(2*i,2*((i+1)%N),2*((i+1)%N)+1,2*i+1) for i in range(N)]
lid=mesh("Lid disk with actual aperture",lidv,lidf,silver)
solid=lid.modifiers.new("Metal thickness","SOLIDIFY");solid.thickness=.00024
# Dark interior, below the aperture, remains fixed.
ring("Recessed interior wall",[(.153,.488),(.153,.435),(.149,.435)],dark)
mesh("Interior bottom",[(.151*math.cos(math.tau*i/N),.151*math.sin(math.tau*i/N),.433) for i in range(N)],[tuple(range(N))],dark)

def pivot(name,x,y,z):
    ob=bpy.data.objects.new(name,None);sc.collection.objects.link(ob)
    ob.location=(U*x,U*y,U*z)
    return ob

# Score seam is the actual small clearance between aperture and seal.
sealhinge=pivot("Seal hinge / far edge",cx+rx,0,z)
v=[(cx+(rx-.0014)*math.cos(math.tau*i/N)-(cx+rx),(ry-.0014)*math.sin(math.tau*i/N),0) for i in range(N)]
seal=mesh("Scored metal panel",v,[tuple(range(N))],silver)
seal.parent=sealhinge
solid=seal.modifiers.new("Panel thickness","SOLIDIFY");solid.thickness=.00022
bevel=seal.modifiers.new("Stamped edge","BEVEL");bevel.width=.00013;bevel.segments=3

# Pull-tab loop, with a genuine hole and solid thickness. Local coordinates
# are relative to a fixed rivet pivot; the rear loop rises as nose presses.
tabpivot=pivot("Pull-tab rivet axis",.012,0,.500)
v=[]
for i in range(N):
    a=math.tau*i/N
    v.extend([(-.030+.073*math.cos(a)-.012,.041*math.sin(a),0),
              (-.045+.039*math.cos(a)-.012,.025*math.sin(a),0)])
tab=mesh("Stamped pull-tab with finger opening",v,[(2*i,2*((i+1)%N),2*((i+1)%N)+1,2*i+1) for i in range(N)],silver)
tab.parent=tabpivot
solid=tab.modifiers.new("Tab thickness","SOLIDIFY");solid.thickness=.00075
bevel=tab.modifiers.new("Rounded stamped metal","BEVEL");bevel.width=.00035;bevel.segments=4
bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=20,radius=.012*U,location=(.012*U,0,.499*U))
rivet=bpy.context.object;rivet.name="Fixed rivet";rivet.scale.z=.32;rivet.data.materials.append(silver)
for p in rivet.data.polygons:p.use_smooth=True

# Original burgundy direction; this is a matched asset proof, not an
# approved reproduction of the exact upright studio plate.
burg=mat("Burgundy studio",(.085,.0028,.0045),.55)
mesh("Studio floor",[(-2,-2,-.511*U),(2,-2,-.511*U),(2,2,-.511*U),(-2,2,-.511*U)],[(0,1,2,3)],burg,scale=False)
def light(name,loc,power,size,color,target,sy=None):
    l=bpy.data.lights.new(name,"AREA");l.energy=power;l.color=color;l.size=size
    if sy:l.shape="RECTANGLE";l.size_y=sy
    o=bpy.data.objects.new(name,l);sc.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(target)-o.location).to_track_quat("-Z","Y").to_euler()
light("Soft key",(-.18,-.21,.24),8,.22,(1,.94,.86),(0,0,.035))
light("Narrow rim",(.19,.04,.21),7,.045,(1,.94,.89),(0,0,.06),.20)
light("Upper softbox",(-.02,.10,.32),6,.18,(.95,.97,1),(0,0,.06))
light("Front fill",(.04,-.35,.11),2,.25,(1,.97,.93),(0,0,.04))
camdata=bpy.data.cameras.new("Lid proof camera");camdata.type="ORTHO"
cam=bpy.data.objects.new("Lid proof camera",camdata);sc.collection.objects.link(cam);sc.camera=cam
def camera(loc,target,scale):
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat("-Z","Y").to_euler()
    camdata.ortho_scale=scale

records=[]
for label,t,s in [("closed",0,0),("part-open",28,-26),("open",61,-73)]:
    tabpivot.rotation_euler.y=math.radians(t)
    sealhinge.rotation_euler.y=math.radians(s)
    bpy.context.view_layer.update()
    assert (tabpivot.matrix_world.translation-Vector((.012*U,0,.500*U))).length<1e-7
    assert (sealhinge.matrix_world.translation-Vector(((cx+rx)*U,0,z*U))).length<1e-7
    # Centre of the panel must move down, not through the lid.
    center=seal.matrix_world@Vector((-rx*U,0,0))
    if s<0:assert center.z<z*U
    records.append({"state":label,"tab_angle_deg":t,"seal_angle_deg":s,"seal_center_m":list(center),"aperture_center_m":[cx*U,0,z*U]})
    camera((.032,-.28,.25),(0,0,.055),.112)
    sc.render.resolution_x=1024;sc.render.resolution_y=896
    sc.render.filepath=str(out/f"lid-{label}.png")
    bpy.ops.render.render(write_still=True)
# Save actual editable asset with opening state reset.
tabpivot.rotation_euler.y=0;sealhinge.rotation_euler.y=0
tex.image.pack()
bpy.ops.wm.save_as_mainfile(filepath=str(out/"s01a-can-lid.blend"))
(out/"lid-proof.json").write_text(json.dumps({"blender":bpy.app.version_string,"artwork_sha256":hashlib.sha256(art.read_bytes()).hexdigest(),"local_scale_m":U,"aperture_semiaxes_mm":[rx*U*1000,ry*U*1000],"states":records,"visual_approval":False,"limitations":["Lid reconstruction based on legacy profile and aperture dimensions, not CAD","Frontal artwork is not a 360-degree texture","No world-space handoff match, no simulation, no full shot","Lighting proof not yet matched to the upright plate"]},indent=2))

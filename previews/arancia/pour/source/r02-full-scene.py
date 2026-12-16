"""Three registered Cycles stills with original artwork and cached stream.
The original package image is a frontal photograph, not a 360-degree label.
Rear surface is neutral red; the lid is reconstructed from legacy dimensions.
"""
import importlib.util,sys,math
from pathlib import Path
import bpy,bmesh
from mathutils import Vector
args=sys.argv[sys.argv.index("--")+1:]
geometry,out,texture=map(Path,args)
# Base module consumes two arguments, then exports reusable scene functions.
sys.argv=sys.argv[:sys.argv.index("--")+1]+[str(geometry),str(out)]
spec=importlib.util.spec_from_file_location("r02_material",Path(__file__).with_name("r02-cycles-material.py"))
base=importlib.util.module_from_spec(spec);spec.loader.exec_module(base)
U=.033/.145
def augment(shot,sc,cam):
    p=shot["can_pose"];scale=p["can_scale"]*U
    # World placement is the legacy projection, not a separate authored track.
    root=bpy.data.objects.new("Registered can pivot",None);bpy.context.collection.objects.link(root)
    root.location=((p["can_center"][0]-.28)*U,0,(.455-p["can_center"][1])*U)
    root.rotation_euler=(0,p["can_angle"],0)
    root.scale=(scale,scale,scale)
    def parent(ob):
        ob.parent=root;return ob
    silver=base.surface("Brushed aluminium",(.45,.42,.37),.24,.85)
    dark=base.surface("Recess interior",(.021,.009,.004),.38,.30)
    red=base.surface("Unphotographed rear red",(.25,.013,.006),.29,.45)
    photo=base.surface("Original Rossa photograph",(.3,.05,.02),.29,.15)
    nodes=photo.node_tree.nodes;links=photo.node_tree.links
    image=nodes.new("ShaderNodeTexImage");image.image=bpy.data.images.load(str(texture.resolve()),check_existing=True);image.extension="CLIP"
    links.new(image.outputs["Color"],nodes.get("Principled BSDF").inputs["Base Color"])
    # Exact original silhouette meridian (average of photographed left/right).
    profile=[(-.517,.021),(-.514,.0825),(-.507,.141),(-.5,.163),(-.494,.168),(-.48,.168),(-.476,.164),(-.464,.1675),(-.438,.181),(-.424,.1835),(-.4,.1835),(.42,.1875),(.456,.1875),(.466,.1845),(.48,.1765),(.495,.1685),(.50,.163),(.505,.1375),(.51,.070),(.511,.0305)]
    N=160
    verts=[(r*math.cos(2*math.pi*j/N),r*math.sin(2*math.pi*j/N),-y) for y,r in profile for j in range(N)]
    faces=[(i*N+j,i*N+(j+1)%N,(i+1)*N+(j+1)%N,(i+1)*N+j) for i in range(len(profile)-1) for j in range(N)]
    can=parent(base.mesh("Photographic can shell",verts,faces,None))
    can.data.materials.append(photo);can.data.materials.append(red);can.data.materials.append(silver)
    uv=can.data.uv_layers.new(name="Legacy projected photograph")
    for poly in can.data.polygons:
        poly.use_smooth=True
        mid=poly.center
        poly.material_index=0 if mid.y<=0 else (2 if mid.z>.44 or mid.z<-.44 else 1)
        for li in poly.loop_indices:
            x,_,z=verts[can.data.loops[li].vertex_index];y=-z
            u=math.cos(.115)*x-math.sin(.115)*y
            v=math.sin(.115)*x+math.cos(.115)*y
            uv.data[li].uv=((512+(u-.005)*1204.706)/1024,1-(727+v*1204.706)/1536)
    # Lid opening is actual geometry in the registered mouth plane. Radial
    # rays from the aperture ellipse meet the circular outer lid exactly.
    cx=.096;rx=.049;ry=.072;outer=.166;z=.49
    # The legacy projected hole ellipse has its depth foreshortened.
    # Keep the opening inside the physical lid circle with a conservative depth.
    ry=.047
    lidv=[]
    for i in range(N):
        a=2*math.pi*i/N;dx=rx*math.cos(a);dy=ry*math.sin(a)
        A=dx*dx+dy*dy;B=2*cx*dx;C=cx*cx-outer*outer
        t=(-B+math.sqrt(B*B-4*A*C))/(2*A)
        lidv.extend([(cx+dx,dy,z),(cx+t*dx,t*dy,z)])
    lidf=[(2*i,2*((i+1)%N),2*((i+1)%N)+1,2*i+1) for i in range(N)]
    parent(base.mesh("Open aluminium lid",lidv,lidf,silver))
    # A shallow dark backing is below the opening, not an opaque plug.
    circle=[(.166*math.cos(2*math.pi*i/N),.166*math.sin(2*math.pi*i/N),.465) for i in range(N)]
    parent(base.mesh("Recess under lid",circle,[tuple(range(N))],dark))
    # Register the aperture center against the original source-space pose.
    bpy.context.view_layer.update()
    aperture=root.matrix_world@Vector((.096,0,.49))
    expected=Vector(((p["lip"][0]-.28)*U,0,(.455-p["lip"][1])*U))
    assert (aperture-expected).length<.00001,(aperture,expected)
    print("Full-scene world aperture residual mm:",(aperture-expected).length*1000,flush=True)
    if shot.get("stream_mesh"):
        v=[];f=[]
        for line in (geometry.parent/shot["stream_mesh"]).read_text().splitlines():
            fields=line.split()
            if fields[0]=="v":v.append(tuple(map(float,fields[1:])))
            elif fields[0]=="f":f.append(tuple(int(x)-1 for x in fields[1:]))
        liquid,_=base.dielectric("Airborne orange liquid",1.335,.025,(1,.998,.99),((.99,.35,.035),25))
        stream=base.mesh("Parcel-derived optical stream",v,f,liquid)
        bm=bmesh.new();bm.from_mesh(stream.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        bm.to_mesh(stream.data);bm.free()
        for face in stream.data.polygons:face.use_smooth=True
for shot in base.data["shots"]:base.scene(shot,augment=augment,samples=96,prefix="full")

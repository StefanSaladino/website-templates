import bpy,sys,json,math,time,os,numpy as np
from mathutils.kdtree import KDTree
import geo
GROUND=bool(os.environ.get('GROUND')) # light and shadow on the counter, instead of the glass itself
from geo import *
SITE='/home/user/website-templates/templates/_drafts/phase/'
SIM='/home/user/work/sim/'
ENTER=[0,4,61,125,262,319,373];LAND=[0,22,79,151,287,343,403]
CENT=[.674,.327,.646,.36,.648,.36,.672]
AIR,GLS,LIQ,ICE=1.0,1.51,1.335,1.31
ICE_WET=1.225 # melt water and dye along the faces make sunken ice easier to see than its bare index would
HS=7.6 # height of a set photo in model units
NT=288
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def mesh(name,v,f,mat,normals_=None,smooth=True):
    me=bpy.data.meshes.new(name);v=to_b(v)
    me.vertices.add(len(v));me.vertices.foreach_set('co',v.astype(np.float32).ravel())
    k=f.shape[1];me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.astype(np.int32).ravel())
    me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype=np.int32))
    me.polygons.foreach_set('use_smooth',np.full(len(f),smooth))
    me.update(calc_edges=True)
    for m in (mat if isinstance(mat,list) else [mat]):me.materials.append(m)
    if normals_ is not None:me.normals_split_custom_set_from_vertices(to_b(normals_).astype(np.float32))
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);return ob
class N:
    """Tiny helper for shader graphs."""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.t.nodes.clear()
        s.out=s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s,typ,_in={},**kw):
        x=s.t.nodes.new('ShaderNode'+typ)
        for k,v in kw.items():setattr(x,k,v)
        for k,v in _in.items():
            sock=x.inputs[k]
            if isinstance(v,bpy.types.NodeSocket):s.t.links.new(v,sock)
            else:sock.default_value=v
        return x
    def math(s,op,a,b=0.,c=None):
        i={0:a,1:b}
        if c is not None:i[2]=c
        return s.n('Math',i,operation=op).outputs[0]
    def vm(s,op,a,b=None,out=0):
        i={0:a}
        if b is not None:i[1]=b
        return s.n('VectorMath',i,operation=op).outputs[out]
    def ramp(s,x,a,b):
        return s.n('MapRange',{0:x,1:a,2:b},interpolation_type='SMOOTHSTEP').outputs[0]
    def surf(s,sh):s.t.links.new(sh,s.out.inputs[0])
    def vol(s,sh):s.t.links.new(sh,s.out.inputs[1])
def dielectric(name,front,back,rough=0.,tint=(1,1,1),volume=None,bump=None):
    """front: medium on the side of the normal. Light rays used for shadows pass straight through."""
    g=N(name)
    b=g.n('BsdfGlass',{'IOR':back/front,'Roughness':rough,'Color':(*tint,1)})
    if bump:b.inputs['Normal'].default_value;g.t.links.new(bump(g),b.inputs['Normal'])
    lp=g.n('LightPath');tr=g.n('BsdfTransparent',{0:(.93*tint[0],.93*tint[1],.93*tint[2],1)})
    g.surf(g.n('MixShader',{0:0. if GROUND else lp.outputs['Is Shadow Ray'],1:b.outputs[0],2:tr.outputs[0]}).outputs[0])
    if volume:volume(g)
    return g
def eye_of(ob):
    a=np.array([0,ob,1.]);a/=np.linalg.norm(a);up=np.array([0,a[2],-a[1]]);return np.array([0,2.3,0])+a*22,a,up
def camera(ob,W,H,crop=None):
    e,a,up=eye_of(ob);c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);sc=bpy.context.scene
    sc.collection.objects.link(o);sc.camera=o
    from mathutils import Matrix,Vector
    r,u,z=[Vector(to_b(np.array(q))) for q in ([1,0,0],up,a)]
    M=Matrix((r,u,z)).transposed().to_4x4();M.translation=Vector(to_b(e));o.matrix_world=M
    c.sensor_fit='VERTICAL';c.sensor_height=7.;c.lens=22.;c.shift_y=.82/7;c.clip_end=500
    sc.render.resolution_x=W;sc.render.resolution_y=H
    if crop: # fractions x0,x1,y0,y1 from the top
        sc.render.use_border=True;sc.render.use_crop_to_border=True
        sc.render.border_min_x,sc.render.border_max_x=crop[0],crop[1];sc.render.border_min_y,sc.render.border_max_y=1-crop[3],1-crop[2]
    return e
def set_image(f):
    """The strip of photographs as it stands behind the glass at frame f."""
    from PIL import Image
    j=max(i for i in range(7) if f>=ENTER[i]);s=float(sm(ENTER[j],LAND[j],f)) if j else 1.
    def load(i):
        im=Image.open(SITE+f'sets/{i}.webp').convert('RGB').resize((1024,506));a=np.asarray(im,float)/255
        # move the picture so the glass always stands at the middle column
        w=1024;sh=int(round((CENT[i]-.5)*w));xs=np.abs(np.arange(-512,w+512)+sh);xs=np.where(xs>=w,2*w-2-xs,xs);return a[:,np.clip(xs,0,w-1)]
    A=load(j)
    if s<1:
        P=load(j-1);k=int(round(s*506));A=np.vstack([P[k:],A[:k]]) if k else P
    return A,j,s
def lin(a):return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def image_px(name,a):
    h,w=a.shape[:2];im=bpy.data.images.new(name,w,h,float_buffer=True,is_data=True)
    b=np.ones((h,w,4),np.float32);b[...,:3]=a[::-1];im.pixels.foreach_set(b.ravel());im.update();return im
def backdrop(f,ob,level,glow,CW=1.9,CH=1.7,amount=.85,slope=.13,gain=(1,1,1),bars=.3):
    A,j,s=set_image(f);L=lin(A);im=image_px('set',L);w_units=HS*2*1024/506
    e,_,_=eye_of(.178)
    floor_line=.84
    def uv(p): # project from the eye to the plane through the glass
        d=p-e;t=(0-e[2])/d[:,2];q=e+d*t[:,None]
        return np.stack([q[:,0]/w_units+.5,(q[:,1]*1.0+(1-.872)*HS)/HS],1)
    g=N('set')
    tc=g.n('UVMap').outputs[0];tex=g.n('TexImage',{0:tc},extension='MIRROR',interpolation='Cubic',image=im)
    geom=g.n('NewGeometry');ee=to_b(eye_of(ob)[0])
    d=g.vm('NORMALIZE',g.vm('SUBTRACT',tuple(ee),geom.outputs['Position']))
    cosv=g.vm('DOT_PRODUCT',d,geom.outputs['Incoming'],out='Value')
    dev=g.math('SQRT',g.math('MAXIMUM',g.math('MULTIPLY',g.math('SUBTRACT',1.,cosv),2.),0.))
    straight=g.math('SUBTRACT',1.,g.ramp(dev,.035,.10))
    if level: # nothing seen through the drink itself may be left see-through
        # position on the plane of the glass
        t=g.vm('SCALE',d);t.node.inputs[3].default_value=1
        px=g.n('SeparateXYZ',{0:g.vm('SUBTRACT',tuple(ee),d)});dz=g.math('DIVIDE',ee[1],g.math('MULTIPLY',g.math('SUBTRACT',px.outputs[1],ee[1]),1.))
        h=g.math('ADD',ee[2],g.math('MULTIPLY',g.math('SUBTRACT',px.outputs[2],ee[2]),g.math('ABSOLUTE',dz)))
        q=ob/math.sqrt(1+ob*ob)
        x_=g.math('MULTIPLY',px.outputs[0],g.math('ABSOLUTE',dz));R_=float(rad(level))
        back=g.math('ADD',level+.01,g.math('MULTIPLY',ob*.98,g.math('SQRT',g.math('MAXIMUM',g.math('SUBTRACT',R_*R_,g.math('MULTIPLY',x_,x_)),0.))))
        inside=g.math('MULTIPLY',g.math('LESS_THAN',h,back),g.math('GREATER_THAN',h,1.50))
        cam=g.n('LightPath').outputs['Is Camera Ray']
        straight=g.math('MULTIPLY',straight,g.math('SUBTRACT',1.,g.math('MULTIPLY',inside,g.math('SUBTRACT',1.,cam))))
    lp=g.n('LightPath')
    col=tex.outputs[0]
    if max(gain)>1: # the set as the drink bends it, lit a little stronger low down where light gathers
        yg=g.n('SeparateXYZ',{0:geom.outputs['Position']}).outputs[2]
        col=g.n('Mix',{0:g.math('MULTIPLY',lp.outputs['Is Transmission Ray'],1.),6:col,7:g.n('Mix',{0:1.,6:col,7:(*gain,1)},data_type='RGBA',blend_type='MULTIPLY',clamp_result=False).outputs[2]},data_type='RGBA').outputs[2]
    em=g.n('Emission',{0:col,1:1.});tr=g.n('BsdfTransparent',{0:(1,1,1,1)})
    g.surf(g.n('MixShader',{0:straight,1:em.outputs[0],2:tr.outputs[0]}).outputs[0])
    if level and max(glow)>0:
        # a reflector card close behind the bowl, no taller than the drink, seen only through it
        q=N('card');cp=q.n('SeparateXYZ',{0:q.n('NewGeometry').outputs['Position']});x=q.math('ABSOLUTE',q.math('ADD',cp.outputs[0],.10));y=cp.outputs[2]
        k=q.math('MULTIPLY',q.math('SUBTRACT',1.,q.ramp(x,CW*.2,CW)),q.math('MULTIPLY',q.ramp(y,1.0,1.7),q.math('SUBTRACT',1.,q.ramp(y,level-.55,level+.08))))
        shade=q.math('SUBTRACT',1.25,q.math('MULTIPLY',q.math('SUBTRACT',y,1.5),slope))
        # two soft upright bars rather than one flat sheet: what gives sunken ice its edges
        bar=lambda c,w:q.math('SUBTRACT',1.,q.ramp(q.math('ABSOLUTE',q.math('SUBTRACT',cp.outputs[0],c)),w*.35,w))
        k=q.math('MULTIPLY',k,q.math('ADD',1.-bars,q.math('MULTIPLY',bars*1.25,q.math('ADD',bar(-.52,.42),bar(.62,.30)))))
        lp2=q.n('LightPath');k=q.math('MULTIPLY',k,q.math('MULTIPLY',lp2.outputs['Is Transmission Ray'],amount))
        q.surf(q.n('MixShader',{0:k,1:q.n('BsdfTransparent',{0:(1,1,1,1)}).outputs[0],2:q.n('Emission',{0:(*glow,1),1:shade}).outputs[0]}).outputs[0])
        cv=np.array([[-3,.8,-1.55],[3,.8,-1.55],[3,level+.3,-1.55],[-3,level+.3,-1.55]],float);c_=mesh('card',cv,np.array([[0,1,2,3]]),q.m,smooth=False)
        c_.visible_camera=False;c_.visible_diffuse=False;c_.visible_glossy=False;c_.visible_shadow=False;c_.visible_volume_scatter=False
    WALL=-3.2
    def grid(P,m,n):
        v=P.reshape(-1,3);i=np.arange(m-1)[:,None]*n;k=np.arange(n-1)[None];fa=np.stack([i+k,i+k+1,i+n+k+1,i+n+k],-1).reshape(-1,4)
        ob_=mesh('back',v,fa,g.m,smooth=False);ob_.data.uv_layers.new(name='uv');u=uv(v)[fa.ravel()]
        ob_.data.uv_layers[0].data.foreach_set('uv',u.astype(np.float32).ravel())
        ob_.visible_diffuse=False;ob_.visible_shadow=False;ob_.visible_volume_scatter=False;return ob_
    X,Z=np.meshgrid(np.linspace(-14,14,60),np.linspace(WALL,9,60))
    if not GROUND:grid(np.stack([X,0*X-.002,Z],-1),60,60)
    X,Y=np.meshgrid(np.linspace(-14,14,60),np.linspace(0,14,40));grid(np.stack([X,Y,0*X+WALL],-1),40,60)
    return L,j,s
def softbox(p,look,w,h,color,power,feather=.35,name='box',cam=False):
    from mathutils import Vector
    g=N(name);uv=g.n('TexCoord').outputs['Generated'];sp=g.n('SeparateXYZ',{0:uv})
    def edge(c,ft):
        d=g.math('SUBTRACT',.5,g.math('ABSOLUTE',g.math('SUBTRACT',c,.5)));return g.ramp(d,0.,ft)
    k=g.math('MULTIPLY',edge(sp.outputs[0],feather),edge(sp.outputs[1],min(.5,feather*w/h)))
    g.surf(g.n('Emission',{0:(*color,1),1:g.math('MULTIPLY',k,power)}).outputs[0])
    me=bpy.data.meshes.new(name);me.from_pydata([(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],[],[(0,1,2,3)]);me.materials.append(g.m)
    o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o)
    P,Q=Vector(to_b(np.array(p,float))),Vector(to_b(np.array(look,float)))
    o.location=P;o.rotation_mode='QUATERNION';o.rotation_quaternion=(P-Q).to_track_quat('Z','Y');o.visible_camera=cam;return o
def world(col,power):
    'dim room'
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=power
def fresh_settings(spp,W,H):
    s=bpy.context.scene;r=s.render;r.engine='CYCLES';r.film_transparent=True;r.resolution_percentage=100
    c=s.cycles;c.samples=spp;c.use_adaptive_sampling=True;c.adaptive_threshold=float(os.environ.get("AT",".012"));c.adaptive_min_samples=int(os.environ.get("AM","16"));c.max_bounces=int(os.environ.get("MB","24"));c.transmission_bounces=c.max_bounces;c.glossy_bounces=10;c.transparent_max_bounces=24;c.diffuse_bounces=2;c.volume_bounces=1
    c.film_transparent_glass=True;c.film_transparent_roughness=.3;c.caustics_reflective=True;c.caustics_refractive=True;c.blur_glossy=.2
    c.sample_clamp_indirect=6;c.sample_clamp_direct=0;c.use_denoising=True;c.denoiser='OPENIMAGEDENOISE';c.pixel_filter_type='BLACKMAN_HARRIS';c.filter_width=1.4
    c.use_light_tree=True;c.seed=0
    s.view_settings.view_transform='Raw' if 'Raw' in [i.identifier for i in s.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'
    r.image_settings.file_format='OPEN_EXR';r.image_settings.color_mode='RGBA';r.image_settings.color_depth='32';r.threads_mode='AUTO';r.use_persistent_data=False

def liquid_mat(volume,rough=0.):
    """One material for the whole body of liquid; the face attribute `ior` holds the step at each surface."""
    g=N('liquid');b=g.n('BsdfGlass',{'IOR':g.n('Attribute',attribute_name='ior').outputs['Fac'],'Roughness':rough,'Color':(1,1,1,1)})
    lp=g.n('LightPath');tr=g.n('BsdfTransparent',{0:(.95,.95,.95,1)})
    g.surf(g.n('MixShader',{0:0. if GROUND else lp.outputs['Is Shadow Ray'],1:b.outputs[0],2:tr.outputs[0]}).outputs[0]);volume(g);return g
def set_ior(me,table):
    mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi)
    a=me.attributes.new('ior','FLOAT','FACE');a.data.foreach_set('value',np.asarray(table,np.float32)[mi])
    me.polygons.foreach_set('material_index',np.zeros(len(mi),np.int32))

def counter(L,j):
    """The set's own counter colour, smooth, a little polished."""
    b=L[int(.88*len(L)):,380:640].reshape(-1,3).mean(0);g=N('counter');gloss=[.10,.22,.22,.10,.22,.10,.30][j]
    d=g.n('BsdfDiffuse',{'Color':(*np.clip(b,0,1),1)}).outputs[0];r=g.n('BsdfGlossy',{'Color':(.9,.9,.9,1),'Roughness':.16}).outputs[0]
    g.surf(g.n('MixShader',{0:g.math('MULTIPLY',g.n('LayerWeight',{0:.5}).outputs['Fresnel'],gloss*2.2),1:d,2:r}).outputs[0])
    v=np.array([[-14,-.004,9],[14,-.004,9],[14,-.004,-3.2],[-14,-.004,-3.2]],float);return mesh('counter',v,np.array([[0,1,2,3]]),g.m,smooth=False)

def flags(d=1.):
    """Two black boards beside the backdrop: they draw the dark lines that give clear glass and ice their edges."""
    q=N('flag')
    x=q.n('SeparateXYZ',{0:q.n('NewGeometry').outputs['Position']}).outputs[0];x=q.math('ABSOLUTE',x)
    k=q.math('MULTIPLY',q.math('MULTIPLY',q.ramp(x,2.3,3.0),q.math('SUBTRACT',1.,q.ramp(x,4.3,5.))),d)
    q.surf(q.n('MixShader',{0:k,1:q.n('BsdfTransparent',{0:(1,1,1,1)}).outputs[0],2:q.n('Emission',{0:(.012,.012,.016,1),1:1.}).outputs[0]}).outputs[0])
    for s in(-1,1):
        v=np.array([[s*2.2,-.0,-2.95],[s*5.1,-.0,-2.95],[s*5.1,8,-2.95],[s*2.2,8,-2.95]],float);o=mesh('flag',v,np.array([[0,1,2,3]]),q.m,smooth=False)
        o.visible_camera=False;o.visible_diffuse=False;o.visible_shadow=False;o.visible_volume_scatter=False

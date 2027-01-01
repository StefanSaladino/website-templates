"""python drink.py OUT f [scale] [spp] [crop]   renders film moment f with Cycles."""
import sys,time
from scene import *
a=sys.argv
OUT=a[1];F=float(a[2]);F=int(F) if F==int(F) else F;SC=float(a[3]) if len(a)>3 else 1.;SPP=int(a[4]) if len(a)>4 else 48
CROP=[float(x) for x in a[5].split(',')] if len(a)>5 else None
T0=time.time();reset()
from turn import turned
D=turned(json.load(open(SIM+f'f{F:.3f}.json')),F);lev=D['level'];ob=D['oblique'];wet=lev>BASE+.012
W,H=int(448*SC),int(1120*SC)
fresh_settings(SPP,W,H)
if os.environ.get('THREADS'):r0=bpy.context.scene.render;r0.threads_mode='FIXED';r0.threads=int(os.environ['THREADS'])
camera(ob,W,H,CROP)
fin=D['finish'];t=F
# ---- light
ROSE=np.array([.03,1.02,.52]) # clear pink: pale where it is thin, deep where it is thick
card=dict([(0,(0,0,0)),(1,(0,0,0)),(2,(.50,.66,1.0)),(3,(.46,.62,1.0)),(4,(1.05,1.0,1.0)),(5,(1.12,1.0,1.02)),(6,(1.0,.72,.62))])
j=max(i for i in range(7) if F>=ENTER[i]);s=float(sm(ENTER[j],LAND[j],F)) if j else 1.
c=np.array(card[j])*s+np.array(card[max(0,j-1)])*(1-s)
def CARD(F): # half width, unused, strength, falloff to the top; eased between the settings
    K=[(0,2.0,.9,.18,1,1,1),(79,2.0,.9,.2,1,1,1),(100,1.8,.88,.30,1,1,1),(125,1.8,.88,.30,1,1,1),(151,2.5,.95,.26,1,1,1),(225,2.5,.95,.26,1,1,1),(287,1.7,.85,.42,1.15,.80,.84),(319,1.7,.85,.42,1.15,.80,.84),(343,1.7,.90,.45,.70,.72,.80),(373,1.7,.90,.45,.70,.72,.80),(403,1.6,.72,.45,2.6,2.2,2.2)]
    x=[q[0] for q in K];v=[float(np.interp(F,x,[q[i] for q in K])) for i in range(1,7)];return v[0],0,v[1],v[2],tuple(v[3:]),float(np.interp(F,[79,100,130,151,268,300,373,403],[.35,.62,.62,.35,.35,.95,.95,.72]))
L,j,s=backdrop(F,ob,lev if wet else 0,tuple(c),*CARD(F))
if not GROUND:flags(.92)
avg=L.mean((0,1));lum=float(avg@[.2,.7,.1])
amb=avg*.55+lum*.25+.012
world(tuple(amb),.26)
warm=(1,.97,.92) if j<6 else (1,.80,.58)
k=.72+.58*min(1,lum/.45)
softbox((-5.2,5.2,6.5),(0,3,0),2.1,6.4,warm,7.5*k,.30,'window')
softbox((5.6,4.4,2.6),(0,2.8,0),.9,6.6,(.95,.98,1),6.5*k,.4,'strip')
softbox((0,10.5,1.5),(0,2,0),6,4,(1,1,1),3.2*k,.45,'top')
softbox((-6.2,3.4,-2.6),(0,2.8,0),1.3,6.0,(1,1,1),9.0*k,.4,'rimL')
softbox((6.2,3.4,-2.8),(0,2.8,0),1.3,6.0,(1,1,1),9.0*k,.4,'rimR')
if F>=130: # soft light that only the garnish answers to
    o_=softbox((-2.5,8.5,8.5),(0,4.6,.8),5,5,(1,.98,.95) if j<6 else (1,.93,.84),11.*max(k,.95),.3,'garnish');o_.visible_glossy=False;o_.visible_transmission=False;o_.visible_volume_scatter=False
if GROUND:
    for o_ in list(bpy.data.objects):
        if o_.name in('garnish','top','window'):bpy.data.objects.remove(o_)
    softbox((-3.9,11.5,-3.6),(0,.6,0),1.9,1.9,warm,75*k,.25,'sun');world(tuple(amb),1.1)
    keep=counter(L,j);cm=bpy.context.scene.camera.data;cm.shift_y=-.18/7
    r_=bpy.context.scene.render;r_.resolution_x=2*W;r_.use_border=r_.use_crop_to_border=True;r_.border_min_x,r_.border_max_x=0,1;r_.border_min_y,r_.border_max_y=.03,.40
    r_.film_transparent=False;cy=bpy.context.scene.cycles;cy.film_transparent_glass=False;cy.sample_clamp_indirect=0;cy.blur_glossy=.05;cy.use_adaptive_sampling=False;cy.diffuse_bounces=3
# ---- ice
ice=[]
def pose(i):
    q=np.array(D['ice'][i]);return q[:3],q[3:].reshape(3,3) # rows are the local axes
for i in range(3):
    if D['ice'][i][1]>6.9:continue
    v,f=ice_mesh(i,96,seed=20+i);n=normals(v,f);p,R=pose(i);v=v@R+p
    # melted flat where it rests against the bowl
    q=np.hypot(v[:,0],v[:,2]);lim=rad(np.clip(v[:,1],BASE+.01,RIM))-.007;hit_=(q>lim)&(v[:,1]<RIM);v[hit_]*=np.stack([lim/q,1+0*q,lim/q],1)[hit_]
    ice.append((i,v,f,normals(v,f)))
def ice_dist(P):
    d=np.full(P.shape[:-1],9.)
    for i,*_ in ice:
        p,R=pose(i);d=np.minimum(d,ice_sdf((P-p)@R.T,HALF[i]-.012,.10))
    return d
# ---- liquid surface: ripples of the V4 choreography, and the liquid climbing the glass and the ice
con,wake=np.array(D['contact']),np.array(D['wake'])
def heights(x,z):
    r=np.hypot(x-wake[0],z-wake[2]);r2=np.hypot(x-con[0],z-con[2]);env=D['hit']+.30*D['impact']
    w=.034*np.sin(r*15-t*.87)*np.exp(-1.6*r)-.05*np.exp(-26*r*r)+.012*np.cos(r2*13-t*.61)+.007*np.sin(x*8+z*4+t*.49)
    calm=.0035*noise3(np.stack([x*2.2,z*2.2,0*x+t*.03],-1),77)
    return lev+env*w+calm
liq=None
def weld(bm):
    import bmesh
    if lev>BASE+.036:bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5);return
    bm.verts.ensure_lookup_table();c=[v for v in bm.verts if v.co.x**2+v.co.y**2<1e-6] # a thin pool has very fine rows: join only its two middles
    m=(min(v.co.z for v in c)+max(v.co.z for v in c))/2
    A=[v for v in c if v.co.z>m];B=[v for v in c if v.co.z<=m];za=max(v.co.z for v in A);zb=min(v.co.z for v in B)
    bmesh.ops.pointmerge(bm,verts=A,merge_co=(0,0,za));bmesh.ops.pointmerge(bm,verts=B,merge_co=(0,0,zb))
    bmesh.ops.dissolve_degenerate(bm,edges=bm.edges,dist=1e-9)
    bad=[e for e in bm.edges if len(e.link_faces)!=2];print('open edges',len(bad),[tuple(round(q,4) for q in e.verts[0].co) for e in bad[:4]])
if wet:
    nr=150;s_=1-(1-np.linspace(0,1,nr))**1.45;RW=float(rad(lev));th=np.arange(NT)*2*np.pi/NT
    rr=s_[:,None]*RW;X=rr*np.sin(th);Z=rr*np.cos(th);Y=heights(X,Z)
    Y=Y+.040*np.exp(-(RW-rr)/.040)
    P=np.stack([X,Y,Z],-1);di=ice_dist(P);Y=Y+.034*np.exp(-np.maximum(di,0)/.042)*(di<.3)
    top=Y[-1];rt=rad(top);X[-1],Z[-1]=rt*np.sin(th),rt*np.cos(th)
    Tg=np.stack([X,Y,Z],-1)
else:top=np.full(NT,BASE+.002)
# ---- glass
gm=dielectric('glass',AIR,GLS)
v,f=revolve(outer_profile(),NT);mesh('outer',v,f,gm.m)
U=upper_side(top);v=U.reshape(-1,3);f=gridfaces(len(U),NT);n=normals(v,f)
if (n[:,0]*v[:,0]+n[:,2]*v[:,2]).mean()>0:f=f[:,::-1]
mesh('inner',v,f,gm.m) # normal points into the bowl, to the air
# ---- drink
im_rough=0.
dye=None
if 145<=F<=268.4:
    # the changing drink: how far the lemon has reached, point by point
    bpy.utils.expose_bundled_modules();import openvdb
    from scipy.ndimage import zoom,gaussian_filter
    c_=gaussian_filter(np.load(f'/home/user/work/dye/{F:.1f}.npy').astype(np.float32),.6);n=c_.shape;hx=2.6/n[0]
    import fast
    pr=[pose(i) for i in range(3)];inside=fast.region(n,hx,-1.3,1.42,-1.3,lev,np.array([q[0] for q in pr]),np.array([q[1] for q in pr]),HALF-.012,.10,INN**2,BELLY,K3,K4,BASE)
    lit=gaussian_filter(np.exp(-3.*fast.shade(c_,hx)),.8);grids=[]
    for nm,a_ in (('lemon',c_),('density',inside),('lit',lit)):
        a_=np.ascontiguousarray(a_.transpose(0,2,1)[:,::-1]) # to blender axes
        gr=openvdb.FloatGrid();gr.copyFromArray(a_,tolerance=1e-4);gr.name=nm;gr.gridClass=openvdb.GridClass.FOG_VOLUME
        T=openvdb.createLinearTransform(hx);T.postTranslate((-1.3+hx/2,-1.3+hx/2,1.42+hx/2));gr.transform=T;grids.append(gr)
    vp=OUT.replace('.exr','.vdb');openvdb.write(vp,grids=grids)
    vd=bpy.data.volumes.new('dye');vd.filepath=vp;dye=bpy.data.objects.new('dye',vd);bpy.context.scene.collection.objects.link(dye)
    g=N('dye');c1=g.n('Attribute',attribute_name='lemon').outputs['Fac'];den=g.n('Attribute',attribute_name='density').outputs['Fac']
    p=g.ramp(c1,.07,.62);thin=g.math('MULTIPLY',g.ramp(c1,.015,.08),g.math('SUBTRACT',1.,g.ramp(c1,.12,.45)))
    blue=np.array([2.6,1.75,.09]);pink=np.array([.02,1.45,.30]);rose=ROSE;viol=np.array([.55,1.5,.05])
    M=2.6;mk=lambda q:(*(1-np.clip(q/M,0,1)),1)
    a1=g.n('Mix',{0:thin,6:mk(blue),7:mk(viol)},data_type='RGBA').outputs[2];a1=g.n('Mix',{0:p,6:a1,7:mk(pink)},data_type='RGBA').outputs[2]
    a1=g.n('Mix',{0:float(fin),6:a1,7:mk(rose)},data_type='RGBA').outputs[2]
    ab=g.n('VolumeAbsorption',{'Color':a1,'Density':g.math('MULTIPLY',den,M)}).outputs[0]
    li=g.n('Attribute',attribute_name='lit').outputs['Fac'];tone=g.n('Mix',{0:li,6:(.46,.012,.30,1),7:(1.35,.13,.50,1)},data_type='RGBA').outputs[2]
    body=g.math('MULTIPLY',g.math('MULTIPLY',den,p),8.*(1-float(fin))**2)
    ex=g.n('VolumeAbsorption',{'Color':(0,0,0,1),'Density':body}).outputs[0];em_=g.n('Emission',{0:tone,1:body}).outputs[0]
    g.vol(g.n('AddShader',{0:ab,1:g.n('AddShader',{0:ex,1:em_}).outputs[0]}).outputs[0]);vd.materials.append(g.m)
    bpy.context.scene.cycles.volume_step_rate=float(os.environ.get('VS','1'));bpy.context.scene.cycles.volume_biased=bool(int(os.environ.get('VB','0')))
def absorb(g):
    if dye:return
    blue=np.array([2.1,1.25,.07])+(np.array([2.6,1.75,.09])-np.array([2.1,1.25,.07]))*float(sm(118,144,F));rose=ROSE
    c=blue*(1-fin)+rose*fin;m=float(c.max())
    g.vol(g.n('VolumeAbsorption',{'Color':(*(1-c/m),1),'Density':m}).outputs[0])
if wet:
    S=inner_side(top)
    nT=nr*NT;V=np.vstack([Tg[::-1].reshape(-1,3),S[1:].reshape(-1,3)]) # top edge ring shared with the wall
    Ft=gridfaces(nr,NT)[:,::-1];Fs=np.vstack([gridfaces(len(S)-1,NT,nT)]);
    j0=(nT-0)*0
    ring=np.arange(NT);link=np.stack([ring,(ring+1)%NT,nT+(ring+1)%NT,nT+ring],-1)
    FA=np.vstack([Ft,link,Fs]);mi=np.r_[np.zeros(len(Ft),int),np.ones(len(link)+len(Fs),int)]
    nn=normals(V,FA)
    if nn[nT+20*NT:nT+21*NT,0]@V[nT+20*NT:nT+21*NT,0]<0:FA=FA[:,::-1]
    m_top,m_side,m_ice=N('liq_air'),N('liq_glass'),N('liq_ice') # markers for the cutting, swapped for one material afterwards
    m_iair=dielectric('ice_air',AIR,ICE)
    liq=mesh('liquid',V,FA,[m_top.m,m_side.m,m_ice.m,m_iair.m]);liq.data.polygons.foreach_set('material_index',mi.astype(np.int32))
    # weld the poles
    import bmesh
    bm=bmesh.new();bm.from_mesh(liq.data);weld(bm);bm.to_mesh(liq.data);bm.free()
else:m_iair=dielectric('ice_air',AIR,ICE)
import pour
sk=pour.skin(D,F,lev);pour.drops(F,lev)
ico=[]
for i,v,f,n in ice:ico.append(mesh(f'ice{i}',v,f,m_ice.m if wet else m_iair.m))
def joined(obs):
    vs=[];fs=[];o=0
    for i,v,f,n in obs:vs.append(v);fs.append(f+o);o+=len(v)
    return np.vstack(vs),np.vstack(fs)
def bool_(ob,cut,op):
    m=ob.modifiers.new('b','BOOLEAN');m.object=cut;m.operation=op;m.solver='MANIFOLD';m.material_mode='TRANSFER'
    dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));ob.modifiers.remove(m);return me
def fix_normals(me,which):
    """Smooth normals per surface, taken from the uncut shapes, so the cut edges stay clean."""
    n=len(me.loops);lv=np.empty(n,np.int32);me.loops.foreach_get('vertex_index',lv);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
    mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);lt=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',lt);lm=np.repeat(mi,lt)
    from scipy.spatial import cKDTree
    N_=np.zeros((n,3),np.float32)
    for k,(sv,sn) in which.items():
        q=np.where(lm==k)[0]
        if not len(q):continue
        d,ix=cKDTree(sv).query(co[lv[q]],k=4,workers=-1);w=1/(d+1e-5)**2;w/=w.sum(1,keepdims=True);N_[q]=(sn[ix]*w[...,None]).sum(1)
    me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));N_/=np.maximum(np.linalg.norm(N_,axis=1,keepdims=True),1e-9);me.normals_split_custom_set(N_)
if wet and ice:
    vi=np.vstack([to_b(v) for _,v,f,n in ice]);ni=np.vstack([to_b(n) for _,v,f,n in ice])
    lvn=normals(V,FA) if nn[nT+20*NT:nT+21*NT,0]@V[nT+20*NT:nT+21*NT,0]>0 else normals(V,FA)
    tv,tn=to_b(V[:nT]),to_b(lvn[:nT]);sv,sn=to_b(V[nT:]),to_b(lvn[nT:])
    if sk and F<200:tv,tn=np.vstack([tv,to_b(sk[0])]),np.vstack([tn,to_b(sk[2])])
    # clean one-sided normals on the shared edge
    Ltop=normals(V[:nT],FA[:len(Ft)]);Ltop=Ltop*np.sign(Ltop[:,1:2]);tn=to_b(Ltop)
    if sk and F<200:tn=np.vstack([tn,to_b(sk[2])])
    Ls=normals(V,FA[len(Ft):])[nT:];Ls=Ls*np.sign((Ls*(V[nT:]-[0,BELLY,0])).sum(1,keepdims=True));sn=to_b(Ls)
    cur=liq
    if sk and F<200: # the stream belongs to the drink
        so=mesh('stream',sk[0],sk[1],m_top.m);cur.data=bool_(cur,so,'UNION');bpy.data.objects.remove(so)
    for o in ico:
        me=bool_(cur,o,'DIFFERENCE');cur.data=me
    fix_normals(cur.data,{0:(tv,tn),1:(sv,sn),2:(vi,-ni)})
    # ice standing out of the drink
    full=mesh('liqfull',V,FA,[m_top.m,m_side.m]);full.data.polygons.foreach_set('material_index',mi.astype(np.int32))
    bm=bmesh.new();bm.from_mesh(full.data);weld(bm);bm.to_mesh(full.data);bm.free()
    if sk and F<200:so=mesh('stream',sk[0],sk[1],m_top.m);full.data=bool_(full,so,'UNION');bpy.data.objects.remove(so)
    for o in ico:
        me=bool_(o,full,'DIFFERENCE')
        bm=bmesh.new();bm.from_mesh(me);names=[m.name if m else '' for m in me.materials]
        kill=[p for p in bm.faces if not names[p.material_index].startswith('liq_ice')];bmesh.ops.delete(bm,geom=kill,context='FACES');bm.to_mesh(me);bm.free()
        me.materials.clear();me.materials.append(m_iair.m);me.polygons.foreach_set('material_index',np.zeros(len(me.polygons),np.int32))
        if len(me.polygons):fix_normals(me,{0:(vi,ni)})
        o.data=me
    bpy.data.objects.remove(full)
if sk and (F>=200 or not wet): # clear tonic, or gin before there is a pool
    so=mesh('stream',sk[0],sk[1],[]);
    if wet:
        full=mesh('liqfull',V,FA,m_top.m);bm=bmesh.new();bm.from_mesh(full.data);weld(bm);bm.to_mesh(full.data);bm.free();so.data.materials.append(m_top.m);so.data=bool_(so,full,'DIFFERENCE');bpy.data.objects.remove(full)
    fix_normals(so.data,{0:(to_b(sk[0]),to_b(sk[2]))});so.data.materials.clear();so.data.materials.append(dielectric('stream',AIR,LIQ,volume=absorb if F<200 else None).m)
if wet:
    set_ior(liq.data,[LIQ/AIR,LIQ/GLS,LIQ/ICE_WET,LIQ/AIR]);liq.data.materials.clear();liq.data.materials.append(liquid_mat(absorb).m)
T_=time.time()
import extras,garnish
extras.add(globals());garnish.add(globals())
if os.environ.get('RISE'):
    import rise;rise.bake(globals(),os.environ['RISE']);sys.exit()
print('extras',round(time.time()-T_,1));print('built',round(time.time()-T0,1),flush=True)
def shoot(p):
    bpy.context.scene.render.filepath=p;T1=time.time();bpy.ops.render.render(write_still=True);print('rendered',round(time.time()-T1,1),flush=True)
    im=bpy.data.images.load(p);w,h=im.size;px=np.empty(w*h*4,np.float32);im.pixels.foreach_get(px);np.save(p.replace('.exr','.npy'),px.reshape(h,w,4)[::-1].astype(np.float16));os.remove(p)
if GROUND:
    for o_ in bpy.data.objects: # the glass itself is not in this picture, only what it does to the counter
        if o_.type=='MESH' and o_.name not in('counter',) and not o_.name.startswith('back'):o_.visible_camera=False
        if o_.name.startswith('card'):o_.hide_render=True
    shoot(OUT)
    for o_ in bpy.data.objects:
        if o_.type in('MESH','VOLUME') and not o_.name.startswith(('counter','back','sun','strip','rim')):o_.hide_render=True
    bpy.context.scene.cycles.samples=32;shoot(OUT.replace('.exr','_bare.exr'))
else:shoot(OUT)

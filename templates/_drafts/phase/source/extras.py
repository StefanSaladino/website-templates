"""What makes it read as cold: fractures, trapped air, dew, fizz, the pour."""
import bpy,math,os,numpy as np
from geo import *
from scene import SIM,mesh,dielectric,N,AIR,GLS,LIQ,ICE,gridfaces,NT
def tubes(P0,P1,r,seg=5,sides=6,bend=None):
    """Tapered fibres as one mesh. P0,P1 (n,3), r (n,)."""
    n=len(P0);t=np.linspace(0,1,seg);d=P1-P0;L=np.linalg.norm(d,axis=1,keepdims=True);d=d/np.maximum(L,1e-9)
    u=np.cross(d,[.31,.8,.52]);u/=np.linalg.norm(u,axis=1,keepdims=True);w=np.cross(d,u);a=np.arange(sides)*2*np.pi/sides
    prof=np.sin(np.pi*np.clip(t*.94+.03,0,1))**.6
    c=P0[:,None]+(P1-P0)[:,None]*t[None,:,None]
    if bend is not None:c=c+bend[:,None]*(4*t*(1-t))[None,:,None]
    v=c[:,:,None]+r[:,None,None,None]*prof[None,:,None,None]*(u[:,None,None]*np.cos(a)[None,None,:,None]+w[:,None,None]*np.sin(a)[None,None,:,None])
    f=gridfaces(seg,sides)[:,::-1];F=(f[None]+(np.arange(n)*seg*sides)[:,None,None]).reshape(-1,4)
    return v.reshape(-1,3),F
def balls(P,r,m=8,n=12,squash=None):
    th=np.linspace(0,np.pi,m);a=np.arange(n)*2*np.pi/n
    s=np.stack([np.sin(th)[:,None]*np.sin(a),np.repeat(np.cos(th)[:,None],n,1),np.sin(th)[:,None]*np.cos(a)],-1).reshape(-1,3)
    f=gridfaces(m,n)[:,::-1];r=np.asarray(r)
    if r.ndim==1:r=r[:,None]
    v=P[:,None]+s[None]*r[:,None,:];F=(f[None]+(np.arange(len(P))*m*n)[:,None,None]).reshape(-1,4);N_=np.repeat(s[None],len(P),0).reshape(-1,3)
    return v.reshape(-1,3),F,N_
_ice={}
def ice_inside(i):
    """Sprays of fine fracture, a loose cloud of trapped air. Local to the block, so they ride with it."""
    if i in _ice:return _ice[i]
    g=np.random.default_rng(90+i);h=HALF[i]*.86;A=[];B=[];R=[];Bd=[]
    # trapped air drawn out into short straight needles, all pointing away from the last part to freeze
    core=(g.random(3)-.5)*h*.5
    for q in range(230):
        d=g.normal(size=3);d/=np.linalg.norm(d);d=d*[1,.55,1] if i!=1 else d*[.5,1,1];d/=np.linalg.norm(d)
        t=.05+.26*g.random()**.7;L=.018+.075*g.random()**2.2;st=core+d*t+g.normal(size=3)*.018
        A.append(st);B.append(st+d*L);R.append(.0010+.0021*g.random()**2.5);Bd.append(d*0)
    A,B,R,Bd=map(np.array,(A,B,R,Bd));ok=(np.abs(A)<h).all(1)&(np.abs(B)<h).all(1);A,B,R,Bd=A[ok],B[ok],R[ok],Bd[ok]
    P=np.vstack([core+g.normal(size=(330,3))*h*.26,(g.random((120,3))-.5)*2*h]);P=P[(np.abs(P)<h).all(1)];r=.0014+.0075*g.random(len(P))**5
    _ice[i]=(A,B,R,Bd,P,r);return _ice[i]
def sheet_mat():
    """A fracture is a thin gap of air: bright only where it catches the light."""
    g=N('crack');co=g.n('TexCoord').outputs['UV'];n1=g.n('TexNoise',{'Vector':co,'Scale':3.2,'Detail':7.,'Roughness':.66,'Distortion':.9}).outputs[0]
    n2=g.n('TexNoise',{'Vector':co,'Scale':17.,'Detail':3.}).outputs[0]
    sp=g.n('SeparateXYZ',{0:co});e=g.math('SUBTRACT',1.,g.math('ADD',g.math('POWER',g.math('ABSOLUTE',sp.outputs[0]),2.),g.math('POWER',g.math('ABSOLUTE',sp.outputs[1]),2.)))
    m=g.math('MULTIPLY',g.ramp(g.math('ADD',n1,g.math('MULTIPLY',g.math('SUBTRACT',n2,.5),.35)),.46,.66),g.ramp(e,0.,.35))
    fr=g.n('LayerWeight',{0:.55}).outputs['Fresnel'];k=g.math('MULTIPLY',m,g.math('ADD',.10,g.math('MULTIPLY',fr,.55)))
    bump=g.n('Bump',{'Strength':.35,'Distance':.01,'Height':n2}).outputs[0]
    gl=g.n('BsdfGlossy',{'Color':(1,1,1,1),'Roughness':.17,'Normal':bump}).outputs[0];tr=g.n('BsdfTransparent',{0:(1,1,1,1)}).outputs[0]
    wt=g.n('BsdfTranslucent',{'Color':(.9,.95,1,1)}).outputs[0];gl=g.n('MixShader',{0:.35,1:gl,2:wt}).outputs[0]
    lp=g.n('LightPath');g.surf(g.n('MixShader',{0:g.math('MULTIPLY',k,g.math('SUBTRACT',1.,lp.outputs['Is Shadow Ray'])),1:tr,2:gl}).outputs[0]);return g.m
def sheets(i):
    g=np.random.default_rng(300+i);h=HALF[i];out=[];n=26
    for k in range(4):
        a=g.normal(size=3);a/=np.linalg.norm(a);s1=np.cross(a,g.normal(size=3));s1/=np.linalg.norm(s1);s2=np.cross(a,s1);o=(g.random(3)-.5)*h*.8
        q=np.linspace(-1,1,n);A,B=np.meshgrid(q,q,indexing='ij');sz=.20+.16*g.random();bw=g.normal(size=3)*.10
        P=o+(s1*A[...,None]+s2*B[...,None])*sz+a*(bw[0]*A*A+bw[1]*A*B+bw[2]*B*B+.03*noise3(np.stack([A*1.7,B*1.7,0*A+k+i*9],-1),7))[...,None]
        lim=h-.055;P=np.clip(P,-lim,lim);out.append((P.reshape(-1,3),np.stack([A,B],-1).reshape(-1,2)))
    i0=(np.arange(n-1)[:,None]*n+np.arange(n-1)[None]).ravel();F=np.stack([i0,i0+n,i0+n+1,i0+1],-1)
    return out,F
def dew(D,F):
    """Beads on the cold outside. The V4 beads and their runs, over a mist of finer ones."""
    g=np.random.default_rng(12);t=F;n=9000
    a=(g.random(n)-.5)*3.3;y=1.85+g.random(n)*2.5;r=.0032+.0085*g.random(n)**3;born=40+230*g.random(n)
    lvl=D['level'];cold=.35+.65*sm(.35,-.25,y-max(lvl,2.6)) # drier above the drink
    patch=.5+.5*noise3(np.stack([a*2.3,y*2.3,0*y],-1),31);grow=np.sqrt(np.clip((t-born)/70,0,1))
    keep=(grow>0)&(g.random(n)<cold*(.35+.9*patch));a,y,r,grow=a[keep],y[keep],r[keep],grow[keep];r=r*grow
    d=np.array(D['dew']) if D['dew'] else np.zeros((0,4))
    A=np.r_[a,d[:,0]];Yy=np.r_[y,d[:,1]];Rr=np.r_[r,d[:,2]*.92];S=np.r_[0*r,d[:,3]]
    ok=Rr>.0018;A,Yy,Rr,S=A[ok],Yy[ok],Rr[ok],S[ok]
    if not len(A):return None
    m,k=6,12;th=np.linspace(0,np.pi*.5,m);ph=np.arange(k)*2*np.pi/k;q=np.random.default_rng(5).random((len(A),3))
    R0=rad(Yy,False);kk=np.where(Yy<BELLY,K1,K2);nx,ny,nz=np.sin(A)*R0,(Yy-BELLY)*kk,np.cos(A)*R0;nn=np.stack([nx,ny,nz],-1);nn/=np.linalg.norm(nn,axis=1,keepdims=True)
    T=np.stack([np.cos(A),0*A,-np.sin(A)],-1);Bt=np.cross(nn,T);Bt*=np.sign(Bt[:,1:2])
    ct,st=np.cos(ph),np.sin(ph);wob=1+.13*np.sin(2*ph[None]+q[:,:1]*6.28)+.07*np.sin(3*ph[None]+q[:,1:2]*6.28)
    long_=1+np.clip(S*22,0,1.3)+.25*np.clip((Rr-.014)/.012,0,1)
    rr=np.sin(th)[None,:,None]*wob[:,None]*Rr[:,None,None];hh=np.cos(th)[None,:,None]*(.52*Rr)[:,None,None]
    vx=rr*ct;vy=rr*st*long_[:,None,None];vy=vy-np.where(vy>0,0,1)*0
    tear=np.where(st>0,1-.35*np.clip(long_-1,0,1)[:,None]*st,1.);vx=vx*tear[:,None]
    P=np.stack([np.sin(A)*R0,Yy,np.cos(A)*R0],-1)
    v=P[:,None,None]+T[:,None,None]*vx[...,None]+Bt[:,None,None]*vy[...,None]+nn[:,None,None]*(hh-.0004)[...,None]
    f=gridfaces(m,k);F_=(f[None]+(np.arange(len(A))*m*k)[:,None,None]).reshape(-1,4)
    v=v.reshape(-1,3);no=normals(v,F_);s=np.sign((no*np.repeat(nn,m*k,0)).sum(1,keepdims=True)).mean()
    if s<0:F_=F_[:,::-1];no=-no
    return v,F_,no
def add(g):
    D,F,ice,pose,lev,wet=g['D'],g['F'],g['ice'],g['pose'],g['lev'],g['wet'];rough=0.
    air_ice=dielectric('air_in_ice',ICE,AIR)
    q=air_ice;b=[n for n in q.t.nodes if n.type=='BSDF_GLASS'][0];mx=[n for n in q.t.nodes if n.type=='MIX_SHADER'][0]
    di=q.n('BsdfDiffuse',{'Color':(.95,.97,1,1)}).outputs[0];tl=q.n('BsdfTranslucent',{'Color':(.95,.97,1,1)}).outputs[0]
    wh=q.n('MixShader',{0:.5,1:di,2:tl}).outputs[0];q.t.links.new(q.n('MixShader',{0:.5,1:b.outputs[0],2:wh}).outputs[0],mx.inputs[1])
    cr=sheet_mat()
    for i,*_ in ice:
        A,B,R_,Bd,P,r=ice_inside(i);p,R=pose(i);v,f=tubes(A,B,R_,bend=Bd);v=v@R+p
        v2,f2,n2=balls(P@R+p,r,7,10);mesh(f'fib{i}',np.vstack([v,v2]),np.vstack([f,f2+len(v)]),air_ice.m)
        o,sf=sheets(i)
        for P2,uv in o:
            s=mesh('sheet',P2@R+p,sf,cr);u=s.data.uv_layers.new(name='UVMap');u.data.foreach_set('uv',uv[sf.ravel()].astype(np.float32).ravel())
    w=dew(D,F)
    if w:mesh('dew',w[0],w[1],dielectric('dew',AIR,1.333).m,w[2])
    if D['fizz']:
        b=np.array(D['fizz']);y=b[:,1];r=b[:,3]*.85;lim=rad(np.clip(y,BASE,RIM))-r-.004;q=np.hypot(b[:,0],b[:,2]);k=np.where(q>lim,lim/np.maximum(q,1e-6),1);b[:,0]*=k;b[:,2]*=k
        ok=(y<lev-r-.004)&(y>BASE+.05)
        # sheets of bubbles sit against the ice, never inside it
        if os.environ.get('CALM'): # the picture under the moving bubbles: only those still clinging to ice and glass
            from scipy.spatial import cKDTree
            free=[];x=F-396 # the frame rise.cpp starts at
            for l in open(SIM+'rise.txt'):
                l=l.split();k=x-int(l[2]);n_=int(l[4])
                if l[0]!='2' and -1e-6<=k<n_-1+1e-6:
                    a=int(min(max(k,0),n_-1));b_=min(a+1,n_-1);p_=np.array(l[5:],float).reshape(-1,4)[:,:3];free.append(p_[a]+(p_[b_]-p_[a])*(k-a))
            near_=cKDTree(np.array(free)).query(np.array(D['fizz'])[:,:3])[0]<.0015;print('loose',len(free),'found',near_.sum(),flush=True);ok&=~near_
        P=b[ok,:3];r=r[ok];in_=g['ice_dist'](P)>r*.6;P=P[in_];r=r[in_]
        v,f,n=balls(P,np.stack([r,r*.94,r],-1),8,12);fz=dielectric('fizz',LIQ,AIR);b=[x for x in fz.t.nodes if x.type=='BSDF_GLASS'][0];mx=[x for x in fz.t.nodes if x.type=='MIX_SHADER'][0]
        fz.t.links.new(fz.n('MixShader',{0:.16,1:b.outputs[0],2:fz.n('BsdfDiffuse',{'Color':(1,1,1,1)}).outputs[0]}).outputs[0],mx.inputs[1]);mesh('fizz',v,f,fz.m,n)

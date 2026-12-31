import bpy,numpy as np,os
from PIL import Image
from scipy import ndimage as nd
from scipy.interpolate import CubicSpline
from geo import *
from scene import mesh,N
MAT='/home/user/website-templates/templates/_drafts/phase/source/materials/bloom.png'
def viola_picture():
    a=np.asarray(Image.open(MAT)).astype(float)[0:372,16:430]/255;r,g,b,al=[a[...,i] for i in range(4)]
    j,i=np.mgrid[0:372,16:430]
    pet=(b>r*1.0)&(b>g*1.06);m=(al>.5)&(i<404)&((j<232)|((j<268)&pet)|((i<216)&(j>=232)&((b>g*1.35)&(b>r*.98)|(j<258)&(i>168))))
    m&=(i<330)|(((i-292)/113)**2+((j-160)/109)**2<1)
    m=nd.binary_closing(np.pad(m,8),iterations=6)[8:-8,8:-8];m=nd.binary_opening(m,iterations=5);l,n=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,n+1)));m=nd.binary_fill_holes(m)
    m=nd.gaussian_filter(m.astype(float),3.0)>.52;m=nd.binary_erosion(m,iterations=1)
    soft=np.clip(nd.gaussian_filter(m.astype(float),1.1)*2-.55,0,1);rgb=a[...,:3].copy()
    ix=nd.distance_transform_edt(~nd.binary_erosion(m,iterations=2),return_distances=False,return_indices=True);rgb=np.where(nd.binary_erosion(m,iterations=2)[...,None],rgb,rgb[ix[0],ix[1]])
    return np.dstack([rgb,soft])
def picture(name,a):
    h,w=a.shape[:2];im=bpy.data.images.new(name,w,h,alpha=True,float_buffer=True,is_data=True);b=a[::-1].astype(np.float32).copy();b[...,:3]=np.where(b[...,:3]<=.04045,b[...,:3]/12.92,((b[...,:3]+.055)/1.055)**2.4);im.pixels.foreach_set(b.ravel());im.update();return im
def rot(a,b,c):
    s,t,u,v,w,r=np.sin(a),np.cos(a),np.sin(b),np.cos(b),np.sin(c),np.cos(c)
    return np.array([[r*v,w*v,-u],[r*u*s-w*t,w*u*s+r*t,v*s],[r*u*t+w*s,w*u*t-r*s,v*t]]) # rows are the local axes
def viola(F):
    fall=1-sm(342,372,F);set_=float(sm(366,370,F)*sm(380,376,F));R=rot(-.20+fall*.63,.10-fall*.82,.05+fall*1.18+set_*.035)
    piv=np.array([-.60,4.755+2.54*fall+.018*set_,.86]);n=120
    a=viola_picture();h,w=a.shape[:2];q=np.linspace(0,1,n);A,B=np.meshgrid(q,q,indexing='ij') # A down, B across
    x=(B*w+16-205)/335.;y=(212-A*h)/335.;rr=np.hypot(x,y);an=np.arctan2(y,x)
    # five petals: each cups along its middle, the margins roll and ruffle
    z=.30*rr*rr-.10*rr+.055*np.cos(5*an-1.57)*rr*1.2+.022*noise3(np.stack([x*6,y*6,0*x],-1),3)*np.clip(rr*2,0,1)+.05*np.sin(9*an)*np.clip(rr-.38,0,1)
    # the two upper petals stand behind the lower three
    z=z-.10*sm(.10,.30,y-.25*np.abs(x))
    P=np.stack([x,y,z],-1).reshape(-1,3)@R+piv
    i0=(np.arange(n-1)[:,None]*n+np.arange(n-1)[None]).ravel();f=np.stack([i0,i0+n,i0+n+1,i0+1],-1)
    g=N('viola');im=picture('viola',a);im.alpha_mode='CHANNEL_PACKED';tx=g.n('TexImage',{0:g.n('UVMap').outputs[0]},image=im,interpolation='Cubic')
    c=g.n('HueSaturation',{'Color':tx.outputs[0],'Value':1.25,'Saturation':1.05}).outputs[0];lum=g.n('RGBToBW',{0:tx.outputs[0]}).outputs[0]
    fine=g.n('TexNoise',{'Vector':g.n('TexCoord').outputs['UV'],'Scale':190.,'Detail':2.}).outputs[0]
    bp=g.n('Bump',{'Strength':.35,'Distance':.012,'Height':g.math('ADD',lum,g.math('MULTIPLY',fine,.25))}).outputs[0]
    p=g.n('BsdfPrincipled',{'Base Color':c,'Roughness':.52,'Sheen Weight':.35,'Sheen Roughness':.4,'Specular IOR Level':.35,'Normal':bp}).outputs[0];tl=g.n('BsdfTranslucent',{'Color':c}).outputs[0]
    s=g.n('MixShader',{0:.28,1:p,2:tl}).outputs[0];g.surf(g.n('MixShader',{0:tx.outputs[1],1:g.n('BsdfTransparent',{0:(1,1,1,1)}).outputs[0],2:s}).outputs[0])
    o=mesh('viola',P,f,g.m);u=o.data.uv_layers.new(name='UVMap');U=np.stack([B,1-A],-1).reshape(-1,2);u.data.foreach_set('uv',U[f.ravel()].astype(np.float32).ravel())
    # green stem running down inside the glass
    s0=np.array([.02,-.05,-.03])@R+piv;cur=CubicSpline([0,.5,1],np.array([s0,s0+[.10,-.16,-.22],s0+[.22,-.42,-.40]]));tube(cur,.020,'stem',(.10,.22,.03))
def tube(cur,r,name,col):
    t=np.linspace(0,1,24);c=cur(t);d=cur(t,1);d/=np.linalg.norm(d,axis=1,keepdims=True);u=np.cross(d,[.3,.1,1]);u/=np.linalg.norm(u,axis=1,keepdims=True);w=np.cross(d,u);a=np.arange(10)*2*np.pi/10
    v=(c[:,None]+r*(u[:,None]*np.cos(a)[None,:,None]+w[:,None]*np.sin(a)[None,:,None])).reshape(-1,3);g=N(name);g.surf(g.n('BsdfPrincipled',{'Base Color':(*col,1),'Roughness':.5}).outputs[0]);mesh(name,v,gridfaces(24,10),g.m)
def twist(F):
    fall=1-sm(334,360,F);set_=float(sm(355,359,F)*sm(369,365,F));R=rot(fall*.63,fall*.47,-fall*.69+set_*.035)
    piv=np.array([.52,4.70+2.54*fall+.018*set_,.74])
    # path in the plane of the curl: out of the ice, over the rim, one loose turn down the outside
    A=np.array([-.36,-.56,.75]);A/=np.linalg.norm(A);e1=np.array([1,0,0])-A*A[0];e1/=np.linalg.norm(e1);e2=np.cross(A,e1)
    q=np.linspace(0,1,14)*2*np.pi*1.12;rr=.185-.055*q/q[-1];cc=np.array([.265,-.40]);L=np.stack([cc[0]+rr*np.cos(q),cc[1]-rr*np.sin(q)],1)
    uv=np.vstack([[[-.70,-.44],[-.60,-.14],[-.38,.10],[-.08,.20],[.20,.13],[.38,-.06],[.45,-.25]],L[1:]])
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(uv,axis=0),axis=1))];s/=s[-1];cur=CubicSpline(s,uv);m=260;t=np.linspace(0,1,m);C2=cur(t);T2=cur(t,1);T2/=np.linalg.norm(T2,axis=1,keepdims=True)
    lift=.02+.30*sm(.42,.80,t)-.10*sm(.25,0,t)
    C=piv0+C2[:,:1]*e1+C2[:,1:]*e2+lift[:,None]*A;T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True)
    Nn=-T2[:,1:]*e1+T2[:,:1]*e2;tw=.35*np.sin(t*5.2+.4);Nn=Nn*np.cos(tw)[:,None]+A*np.sin(tw)[:,None];Nn-=T*(Nn*T).sum(1,keepdims=True);Nn/=np.linalg.norm(Nn,axis=1,keepdims=True);W=np.cross(T,Nn)
    k=44;a=np.arange(k)*2*np.pi/k;ex=.22;cx=np.sign(np.cos(a))*np.abs(np.cos(a))**ex;cy=np.sign(np.sin(a))*np.abs(np.sin(a))**.5
    wid=.158*(1+.10*np.sin(t*17)+.05*np.sin(t*41+1))*np.minimum(1,np.minimum(t,1-t)*22+.35)**.6;th=.026
    curl=-.10*cx**2 # the strip bows across its width
    v=C[:,None]+W[:,None]*(wid[:,None]*cx)[...,None]+Nn[:,None]*((th*cy)[None]+curl[None]*wid[:,None]*1.2)[...,None]
    v=v.reshape(-1,3);v=v+0.006*noise3(v*9,4)[:,None]*np.repeat(Nn,k,0);v=(v-piv0)@R+piv
    f=gridfaces(m,k);skin=np.tile(np.sin(a+np.pi/k)>.30,m-1)
    z=N('zest');co=z.n('TexCoord').outputs['UV'];vo=z.n('TexVoronoi',{'Vector':co,'Scale':1.,'Randomness':.9},feature='SMOOTH_F1').outputs[0];no=z.n('TexNoise',{'Vector':co,'Scale':.35,'Detail':4.}).outputs[0]
    pit=z.ramp(vo,.05,.55);bp=z.n('Bump',{'Strength':.5,'Distance':.007,'Height':pit}).outputs[0]
    c=z.n('Mix',{0:z.math('ADD',z.math('MULTIPLY',pit,.45),z.math('MULTIPLY',no,.5)),6:(.86,.34,.003,1),7:(1.,.60,.012,1)},data_type='RGBA').outputs[2]
    z.surf(z.n('BsdfPrincipled',{'Base Color':c,'Roughness':.30,'Normal':bp,'Subsurface Weight':.25,'Subsurface Radius':(.05,.03,.008),'Subsurface Scale':.6,'Coat Weight':.25,'Coat Roughness':.15}).outputs[0])
    q=N('pith');n2=q.n('TexNoise',{'Vector':q.n('TexCoord').outputs['UV'],'Scale':1.3,'Detail':6.,'Roughness':.7}).outputs[0]
    pc=q.n('Mix',{0:n2,6:(.90,.74,.36,1),7:(.98,.92,.72,1)},data_type='RGBA').outputs[2]
    q.surf(q.n('BsdfPrincipled',{'Base Color':pc,'Roughness':.55,'Normal':q.n('Bump',{'Strength':.5,'Distance':.012,'Height':n2}).outputs[0],'Subsurface Weight':.4,'Subsurface Radius':(.08,.06,.03),'Subsurface Scale':.7}).outputs[0])
    nn=normals(v,f);
    if (nn.reshape(m,k,3)*Nn[:,None]*np.sign(cy)[None,:,None]).sum()<0:f=f[:,::-1]
    o=mesh('twist',v,f,[z.m,q.m]);o.data.polygons.foreach_set('material_index',np.where(skin,0,1).astype(np.int32))
    U=np.stack([np.repeat(t*170,k),np.tile(cx*11,m)],-1);u=o.data.uv_layers.new(name='UVMap');u.data.foreach_set('uv',U[f.ravel()].astype(np.float32).ravel())
piv0=np.array([.52,4.70,.74])
def add(g):
    F=g['F']
    if F>=334:twist(F)
    if F>=342:viola(F)

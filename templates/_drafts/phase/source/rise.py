"""Where a bubble in the drink is seen: through the glass and the drink, as the camera bends it.  Called by drink.py with RISE=out.npz, once the scene stands."""
import numpy as np
from geo import *
from scene import eye_of,SIM,GLS,LIQ
def hit(o,d,inside,t0,t1,n=90):
    """First place along the ray where it meets the wall of the bowl, and the outward normal there."""
    g=lambda p:np.hypot(p[...,0],p[...,2])-rad(p[...,1],inside)
    s=np.linspace(0,1,n)[:,None];T=t0+(t1-t0)*s;v=g(o+d*T[...,None]);neg=v<0;k=np.argmax(neg,0);ok=neg.any(0);i=np.arange(len(k));a=T[np.maximum(k-1,0),i];b=T[k,i]
    for _ in range(34):
        m=(a+b)/2;q=g(o+d*m[:,None])<0;b=np.where(q,m,b);a=np.where(q,a,m)
    p=o+d*b[:,None];h=1e-4;e=INN if inside else OUT;y=p[:,1];kk=np.where(y<BELLY,K3 if inside else K1,K4 if inside else K2)
    N=np.stack([p[:,0],(y-BELLY)*kk,p[:,2]],-1);N/=np.linalg.norm(N,axis=1,keepdims=True);return p,N,ok
def bend(d,n,eta):
    c=-(d*n).sum(1);k=1-eta*eta*(1-c*c);return eta*d+(eta*c-np.sqrt(np.maximum(k,0)))[:,None]*n,k>0
def ray(q,ob):
    """q (n,2): place on the picture, in units of the model; gives the ray inside the drink."""
    e,a,up=eye_of(ob);d=-a*22+np.array([1.,0,0])*q[:,:1]+up*q[:,1:];d/=np.linalg.norm(d,axis=1,keepdims=True);o=np.repeat(e[None],len(q),0)
    p,n,k1=hit(o,d,False,np.full(len(q),18.),np.full(len(q),26.));d1,_=bend(d,n,1/GLS);p2,n2,k2=hit(p,d1,True,0*d1[:,0],0*d1[:,0]+.6);d2,_=bend(d1,n2,GLS/LIQ);return p2,d2/np.linalg.norm(d2,axis=1,keepdims=True),k1&k2
def see(P,ob):
    """Newton: which place on the picture shows the point P."""
    e,a,up=eye_of(ob);D=P-e;z=-(D@a);q=np.stack([D[:,0]*22/z,(D@up)*22/z],-1);q[:,0]*=1.05
    def miss(q):
        p,d,ok=ray(q,ob);w=P-p;w=w-(w*d).sum(1,keepdims=True)*d;return np.stack([w[:,0],w@up],-1),ok,p
    best=np.full(len(P),9.);Q=q.copy();ok_=np.zeros(len(P),bool)
    for it in range(14):
        m,ok,p=miss(q);r=np.hypot(*m.T);b=(r<best)&ok;best[b]=r[b];Q[b]=q[b];ok_|=b;h=2e-3
        mx,_,_=miss(q+[h,0]);my,_,_=miss(q+[0,h]);J=np.stack([(mx-m)/h,(my-m)/h],-1);det=J[:,0,0]*J[:,1,1]-J[:,0,1]*J[:,1,0];det=np.where(np.abs(det)<1e-3,1e-3,det)
        s=np.stack([(J[:,1,1]*m[:,0]-J[:,0,1]*m[:,1])/det,(J[:,0,0]*m[:,1]-J[:,1,0]*m[:,0])/det],-1);q=q-np.clip(np.nan_to_num(s),-.15,.15);bad=~ok;q[bad]=Q[bad]*.995
    p,d,_=ray(Q,ob);return Q,best<.004,p,np.abs(1/det)
def bake(g,out):
    D=g['D'];ob=D['oblique'];L=[[float(x) for x in l.split()] for l in open(SIM+'rise.txt')];R=[];at=[0]
    for l in L:R.append(np.array(l[5:]).reshape(-1,4));at.append(at[-1]+len(R[-1]))
    A=np.vstack(R);P=A[:,:3].copy();r=A[:,3]*.85
    lim=rad(np.clip(P[:,1],BASE,RIM))-r-.004;q=np.hypot(P[:,0],P[:,2]);k=np.where(q>lim,lim/np.maximum(q,1e-6),1);P[:,0]*=k;P[:,2]*=k
    import seen
    e_,a_,up=[np.asarray(q,float) for q in eye_of(ob)];pr=[g['pose'](k) for k in range(3)];pos=np.array([q[0] for q in pr]);rot=np.array([q[1] for q in pr]);nan=np.full((len(P),2),np.nan)
    view=lambda P,q=nan:seen.see(P.copy(),e_,a_,up,pos,rot,q)
    Q,E,wet,ice=view(P)
    for _ in range(2): # a bubble that lost its way starts again from its neighbour on the path
        bad=E>.004;near=Q.copy();near[1:][bad[1:]]=Q[:-1][bad[1:]];q2=np.where(bad[:,None],near,np.nan);n_=np.where(bad)[0]
        if len(n_):
            A_=view(P[n_],q2[n_]);b=A_[1]<E[n_];Q[n_[b]],E[n_[b]],wet[n_[b]],ice[n_[b]]=A_[0][b],A_[1][b],A_[2][b],A_[3][b]
    ok=E<.004;h=np.maximum(r,.004);X1,X2=view(P+np.array([1.,0,0])*h[:,None],Q),view(P-np.array([1.,0,0])*h[:,None],Q);Y1,Y2=view(P+up*h[:,None],Q),view(P-up*h[:,None],Q)
    sx=np.abs(X1[0]-X2[0])[:,0]/2*r/h;sy=np.abs(Y1[0]-Y2[0])[:,1]/2*r/h;p=ray(Q,ob)[0]
    import bpy
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    e=eye_of(ob)[0];dg=bpy.context.evaluated_depsgraph_get();gar=np.zeros(len(P),bool)
    for o in bpy.data.objects:
        if o.type=='MESH' and o.name.startswith(('viola','twist','stem','sepal')):
            t=BVHTree.FromObject(o,dg)
            for i in range(len(P)):
                if gar[i] or not ok[i]:continue
                a=Vector(to_b(p[i]));b=Vector(to_b(P[i]));v=b-a
                if t.ray_cast(a,v.normalized(),v.length)[0] is not None:gar[i]=True;continue
                a=Vector(to_b(e));b=Vector(to_b(p[i]));v=b-a
                if t.ray_cast(a,v.normalized(),v.length)[0] is not None:gar[i]=True
    print('bubbles',len(L),'points',len(P),'found',ok.mean().round(3),'behind ice',(ice>0).mean().round(3),'behind garnish',gar.mean().round(3),[o.name for o in bpy.data.objects if o.type=='MESH'])
    # as fractions of the picture's width and height
    np.savez(out,kind=[int(l[0]) for l in L],wait=[l[2] for l in L],cycle=[l[3] for l in L],at=at,x=Q[:,0]/2.8+.5,y=.5-(Q[:,1]-.82)/7,rx=sx/2.8,ry=sy/7,ok=ok,ice=ice,gar=gar,z=P[:,2],P=P,depth=wet,miss=E)

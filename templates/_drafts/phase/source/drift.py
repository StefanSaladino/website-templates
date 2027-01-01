"""python drift.py FRAMES SITE   how everything moves between the pictures the film may not melt together (ice and garnish falling): SITE/drift.bin
For each stretch of 1, 2, 4 and 8 pictures: how far the matter seen at a point, halfway through, travels from the first picture to the last. Page and test() use it alike."""
import numpy as np,cv2,os,sys,json,zlib,struct
from concurrent.futures import ProcessPoolExecutor
src=sys.argv[1] if len(sys.argv)>1 else '/home/user/work/film';C='/home/user/work/flowc';cv2.setNumThreads(1)
CELL=int(os.environ.get('CELL','16'));W,H=560,1400;GW,GH=W//CELL,H//CELL if H%CELL==0 else -(-H//CELL);LEVELS=(1,2,4,8)
P=json.load(open('/home/user/work/plan.json'));FAST=P['fast'];N=len(P['t'])
Y,X=np.mgrid[:H,:W].astype(np.float32)
def pre(i):
    c=f'{C}/{i:04}.npy'
    if os.path.exists(c):return np.load(c).astype(np.float32)
    from post import develop
    a=develop(f'{src}/{i:04}.npy');o=np.dstack([a[...,:3]*a[...,3:],a[...,3]]).astype(np.float32);np.save(c,o.astype(np.float16));return o
def grey(p):return (np.clip((p[...,:3]+.35*(1-p[...,3:])).mean(-1),0,1)*255).astype(np.uint8)
def dis(a,b):
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM);d.setFinestScale(1);return d.calc(a,b,None)
def at(F,x,y):return cv2.remap(F,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
def flows(i):
    p=f'{C}/f{i:04}.npz'
    if os.path.exists(p):return
    a,b=grey(pre(i)),grey(pre(i+1));np.savez(p,f=dis(a,b).astype(np.float16),g=dis(b,a).astype(np.float16))
def F_(i):return np.load(f'{C}/f{i:04}.npz')['f'].astype(np.float32)
def G_(i):return np.load(f'{C}/f{i:04}.npz')['g'].astype(np.float32)
def field(a,L):
    if L==1:
        f,g=F_(a),G_(a);S=(f-g)/2
        for _ in range(4):S=(at(f,X-.5*S[...,0],Y-.5*S[...,1])-at(g,X+.5*S[...,0],Y+.5*S[...,1]))/2
        return S
    m=a+L//2;u=np.zeros((H,W,2),np.float32);v=u.copy()
    for k in range(m,a+L):u=u+at(F_(k),X+u[...,0],Y+u[...,1])
    for k in range(m-1,a-1,-1):v=v+at(G_(k),X+v[...,0],Y+v[...,1])
    return u-v
def coarse(S,L):
    # steps of a quarter picture dot for neighbours, half for every second, one for every fourth, two for every eighth; what hardly moves stands still
    s=cv2.medianBlur(cv2.resize(S,(GW,GH),interpolation=cv2.INTER_AREA),3);s[np.hypot(s[...,0],s[...,1])<.35*L]=0;return np.clip(np.round(s*4/L),-127,127).astype(np.int8)
def fine(q,L):return cv2.resize(q.astype(np.float32)*L/4,(W,H),interpolation=cv2.INTER_LINEAR)
def between(A,B,S,w):
    """what the shader does"""
    d=at(S,X,Y)
    for _ in range(2):d=at(S,X+(.5-w)*d[...,0],Y+(.5-w)*d[...,1])
    return at(A,X-w*d[...,0],Y-w*d[...,1])*(1-w)+at(B,X+(1-w)*d[...,0],Y+(1-w)*d[...,1])*w
def spans():
    out=[]
    for L in LEVELS:
        for a in range(0,N-1,L):
            b=a+L
            if b<=N-1 and any(FAST[a:b]):out.append((a,L))
    return out
def make(s):return s,coarse(field(*s),s[1])
def test(a,L):
    q=coarse(field(a,L),L);k=float(np.abs(q).max())*L/4;S=fine(q,L);A,B=pre(a),pre(a+L);out=[]
    for j in range(1,L):
        if L>4 and j%(L//4):continue
        m=pre(a+j);w=j/L;ch=cv2.dilate((np.abs(A-B).max(-1)>.06).astype(np.uint8),np.ones((9,9)))>0;e=lambda p:float(np.sqrt(((p-m)[ch]**2).mean()))*1000
        out.append((e(A if w<.5 else B),e(A*(1-w)+B*w),e(between(A,B,S,w))))
    return a,L,round(k,1),np.round(np.mean(out,0)).astype(int).tolist()
def t_(x):return test(*x)
if __name__=='__main__':
    need=sorted({k for a,L in spans() for k in range(a,a+L)})
    with ProcessPoolExecutor(4) as ex:
        list(ex.map(flows,need,chunksize=4))
        if len(sys.argv)<3:
            print('first, pictures, farthest px | error x1000: hold, melt, moved')
            for r in ex.map(t_,[(a,L) for L in LEVELS[1:] for a in [*range(48,256,48),592,608,624] if a%L==0]):print(*r)
            sys.exit()
        R=list(ex.map(make,spans(),chunksize=4))
    R.sort(key=lambda r:(r[0][1],r[0][0]));head=struct.pack('<HBBB3x',len(R),GW,GH,4)+b''.join(struct.pack('<HBB',a,L,0) for (a,L),_ in R)
    q=np.stack([r[1] for r in R]).astype(np.uint8).transpose(0,3,1,2);d=q.copy();d[1:]-=q[:-1] # each field as the change from the one before
    body=head+d.tobytes();z=zlib.compress(body,9);open(sys.argv[2]+'/drift.bin','wb').write(z);print(len(R),'stretches',len(body),'->',len(z),'bytes; largest step',np.abs(q.astype(np.int8)).max())

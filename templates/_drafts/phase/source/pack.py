"""python pack.py FRAMES SITE quality   develops the renders and writes the page's film: film/N.bin, map.js, stills/, counter/"""
import json,sys,os,numpy as np,io,shutil
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from post import develop
src,site,Q=sys.argv[1],sys.argv[2],int(sys.argv[3]);P=json.load(open('/home/user/work/plan.json'));T,FL=P['t'],P['fast'];W,H=[int(x) for x in os.environ.get('SIZE','560x1400').split('x')];SPAN=24
STILLS=[0,60,116,201,313,371,413]
def one(i):
    p=f'{src}/{i:04}.npy';j=i
    if not os.path.exists(p): # stand in with the nearest one while the render is unfinished
        j=min((k for k in range(len(T)) if os.path.exists(f'{src}/{k:04}.npy')),key=lambda k:abs(T[k]-T[i]));p=f'{src}/{j:04}.npy'
    a=develop(p)
    if a.shape[1]!=W:a=np.stack([np.asarray(Image.fromarray(a[...,c].astype(np.float32)).resize((W,H),Image.LANCZOS)) for c in range(4)],-1).clip(0,1)
    col=a[...,:3]*a[...,3:];al=a[...,3];rows=np.where(al.max(1)>.02)[0];y0=int(max(0,rows[0]-2)//2*2);h=H-y0
    im=np.concatenate([col[y0:],np.repeat(al[y0:,:,None],3,2)],1);b=io.BytesIO();Image.fromarray((im*255+.5).astype(np.uint8)).save(b,'WEBP',quality=Q,method=5);return i,y0,b.getvalue(),j!=i
if __name__=='__main__':
    n=len(T);os.makedirs(site+'/film',exist_ok=True);[os.remove(site+'/film/'+f) for f in os.listdir(site+'/film')]
    with ProcessPoolExecutor(int(os.environ.get('JOBS','4'))) as ex:R=list(ex.map(one,range(n),chunksize=8))
    banks=[]
    for run in range((n+SPAN-1)//SPAN):
        for k in range(4):
            ids=[i for i in range(run*SPAN+k,min(n,(run+1)*SPAN),4)];d=b'';ends=[0]
            for i in ids:d+=R[i][2];ends.append(len(d))
            if ids:open(f'{site}/film/{len(banks)}.bin','wb').write(d)
            banks.append([len(ids),ends])
    size=sum(len(r[2]) for r in R);print(n,'pictures',round(size/1e6,1),'MB, stand-ins',sum(r[3] for r in R))
    json.dump({},open('/dev/null','w'));c=[]
    for f in sorted(os.listdir('/home/user/work/counter')) if os.path.isdir('/home/user/work/counter') else []:
        if f.endswith('.webp'):c.append([float(f[:-5]),f])
    if c:shutil.rmtree(site+'/counter',ignore_errors=True);shutil.copytree('/home/user/work/counter',site+'/counter',ignore=lambda d,x:[y for y in x if not y.endswith('.webp')])
    m={'size':[W,H],'span':SPAN,'at':[round(t,3) for t in T],'held':''.join(map(str,FL)),'skip':[r[1] for r in R],'banks':banks}
    open(site+'/map.js','w').write('const film='+json.dumps(m,separators=(',',':'))+';\nconst counter='+json.dumps(sorted(c),separators=(',',':'))+';\n')
    os.makedirs(site+'/stills',exist_ok=True)
    for f in STILLS:
        i=min(range(n),key=lambda k:abs(T[k]-f));p=f'{src}/{i:04}.npy'
        if not os.path.exists(p):p=f'{src}/{min((k for k in range(n) if os.path.exists(f"{src}/{k:04}.npy")),key=lambda k:abs(T[k]-f)):04}.npy'
        Image.fromarray((develop(p)*255+.5).astype(np.uint8)).save(f'{site}/stills/{f}.webp',quality=86,method=6)

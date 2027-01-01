"""python pack_fine.py HI SITE quality [only what is missing]   the finer copies: sharp/N.webp, cut like the film's pictures"""
import sys,os,json,re,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageFilter
from post import develop
src,site,Q=sys.argv[1],sys.argv[2],int(sys.argv[3]);M=json.loads(re.search(r'const film=(\{.*?\});\n',open(site+'/map.js').read(),re.S).group(1));W,H=M['size'];FW,FH=W*3//2,H*3//2
def crisp(a,r=1.1,p=70):
    """Colour left, solidity right, with the softness of the render's own filter taken back a little."""
    al=(a[...,3:]*255+.5).astype(np.uint8);c=Image.fromarray((a[...,:3]*a[...,3:]*255+.5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(r,p,1));return np.concatenate([np.minimum(np.asarray(c),al),np.repeat(al,3,2)],1)
def one(i):
    p=f'{src}/{i:04}.npy';o=f'{site}/sharp/{i}.webp'
    if not os.path.exists(p):return 0
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(p):return os.path.getsize(o)
    a=develop(p);assert a.shape[:2]==(FH,FW),a.shape;y=M['skip'][i]*3//2;im=crisp(a)[y:]
    Image.fromarray(im).save(o,'WEBP',quality=Q,method=5,use_sharp_yuv=True);return os.path.getsize(o)
if __name__=='__main__':
    os.makedirs(site+'/sharp',exist_ok=True)
    with ProcessPoolExecutor(int(os.environ.get('JOBS','3'))) as e:S=list(e.map(one,range(len(M['at'])),chunksize=8))
    n=sum(x>0 for x in S);print(n,'fine pictures',round(sum(S)/1e6,1),'MB, mean',round(sum(S)/max(n,1)/1e3),'KB')
    each=next(k for k in (1,2,4,8) if all(S[::k]));t=re.sub(r'"fine":.*?"span"','"span"',open(site+'/map.js').read())
    open(site+'/map.js','w').write(t.replace('"span":','"fine":[%d,%d],"each":%d,"span":'%(FW,FH,each),1))
    for i in range(len(S)):
        o=f'{site}/sharp/{i}.webp'
        if i%each and os.path.exists(o):os.remove(o)
    print('one sharp picture every',each)

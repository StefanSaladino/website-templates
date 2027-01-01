"""Is every sharp picture the same moment as its film picture? Prints the odd ones."""
import numpy as np,os,json
from concurrent.futures import ProcessPoolExecutor
T=json.load(open('/home/user/work/plan.json'))['t'];I=[i for i in range(725) if os.path.exists(f'/home/user/work/hi/{i:04}.npy')]
def g(p,n):
    a=np.nan_to_num(np.load(p).astype(np.float32));k=a.shape[1]//n;h=a.shape[0]//k;return np.clip(a[:h*k,:n*k].reshape(h,k,n,k,4).mean((1,3)),0,1.5)**.45
def d(i):a,b=g(f'/home/user/work/film/{i:04}.npy',70),g(f'/home/user/work/hi/{i:04}.npy',70);return float(np.percentile(np.abs(a-b),99.5)),float(np.abs(a-b).mean())
if __name__=='__main__':
    with ProcessPoolExecutor(3) as e:R=list(e.map(d,I,chunksize=8))
    o=sorted(zip(R,I),reverse=True)[:12];print(len(I),'median',np.median([r[0] for r in R]));print([(i,round(T[i],1),round(r[0],3),round(r[1],4)) for r,i in o])

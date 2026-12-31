"""Looks for odd pictures: how far each is from the average of its neighbours, against what is usual around it."""
import numpy as np,json
from concurrent.futures import ProcessPoolExecutor
T=json.load(open('/home/user/work/plan.json'))
def rd(i):a=np.load(f'/home/user/work/film/{i:04}.npy').astype(np.float32);h,w=a.shape[:2];a=a[:h//8*8,:w//8*8].reshape(h//8,8,w//8,8,4).mean((1,3));return np.isfinite(a).all(),np.clip(np.nan_to_num(a),0,1.5)**.45
with ProcessPoolExecutor(2) as e:R=list(e.map(rd,range(725),chunksize=16))
print('bad numbers',[i for i,r in enumerate(R) if not r[0]]);A=[r[1] for r in R]
e=np.array([np.percentile(np.abs(A[i]-(A[i-1]+A[i+1])/2),99) if 0<i<724 else 0 for i in range(725)]);d=np.array([np.abs(A[i]-A[i-1]).mean() if i else 0 for i in range(725)])
med=np.array([np.median(e[max(0,i-6):i+7]) for i in range(725)]);q=np.argsort(-(e/(med+.01)))[:14];print([(int(i),round(T['t'][i],1),round(float(e[i]),3),round(float(med[i]),3)) for i in q])
# overall brightness flicker
m=np.array([a[...,:3].mean() for a in A]);f=np.abs(m[1:-1]-(m[:-2]+m[2:])/2);q=np.argsort(-f)[:8];print('flicker',[(int(i)+1,round(T['t'][i+1],1),round(float(f[i]),4)) for i in q])

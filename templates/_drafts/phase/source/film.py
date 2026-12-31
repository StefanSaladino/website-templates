"""python film.py OUTDIR scale spp workers [first last]  renders every planned moment that is not there yet, coarse first."""
import json,sys,os,subprocess,time
out,sc,spp,nw=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);lo,hi=[float(x) for x in sys.argv[5:7]] if len(sys.argv)>5 else (0,413)
os.makedirs(out,exist_ok=True);T=json.load(open('/home/user/work/plan.json'))['t']
order=[];seen=set()
for st in (32,8,2,1):
    for i in range(0,len(T),st):
        if i not in seen:seen.add(i);order.append(i)
order=[i for i in order if lo<=T[i]<=hi];env=dict(os.environ,THREADS=os.environ.get('THREADS',str(max(1,4//nw))));run={}
def go(i):
    f=T[i];s=int(spp*(.8 if 145<=f<270 else 1.15 if f<66 else 1));return subprocess.Popen(['python3','drink.py',f'{out}/{i:04}.exr',repr(f),sc,str(s)],env=env,stdout=subprocess.DEVNULL,stderr=open(f'{out}/err.txt','a'))
t0=time.time();n=0;fail={}
while order or run:
    while order and len(run)<nw:
        i=order.pop(0)
        if not os.path.exists(f'{out}/{i:04}.npy'):run[i]=go(i)
    for i,p in list(run.items()):
        if p.poll() is not None:
            del run[i];n+=1
            v=f'{out}/{i:04}.vdb'
            if os.path.exists(v):os.remove(v)
            if not os.path.exists(f'{out}/{i:04}.npy'):
                fail[i]=fail.get(i,0)+1
                if fail[i]<3:order.append(i)
                else:print('FAILED',i,T[i],flush=True)
            if n%20==0:print(n,'left',len(order),round((time.time()-t0)/n,1),'s each',flush=True)
    time.sleep(.1)
print('DONE',n,flush=True)

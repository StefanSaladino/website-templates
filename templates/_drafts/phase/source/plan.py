"""Chooses the moments to render: close together where things move fast on a phone, further apart where little does."""
import numpy as np,json
from geo import HALF,sm
PX=82. # screen px of a phone per model unit
PACE=[[0,0],[.29,4],[1.03,22],[1.94,61],[2.67,79],[3.62,125],[4.39,151],[6.06,262],[6.86,287],[7.69,319],[8.53,343],[9.36,373],[10.35,403],[10.90,413]]
fine=np.fromfile('/home/user/work/sim/fine.dat',np.float32).reshape(-1,3,12) # one pose each 1/14 frame
def scroll(f):return np.interp(f,[p[1] for p in PACE],[p[0]*758 for p in PACE])
def ice(k): # fastest corner, px per 1/14 frame
    k=min(k,len(fine)-2);m=0
    for i in range(3):
        for c in ((1,1,1),(1,-1,1),(-1,1,1),(-1,-1,1)):
            q=lambda n:(fine[n,i,:3]+(np.array(c)*HALF[i])@fine[n,i,3:].reshape(3,3))[:2]
            if fine[k,i,1]<6.6:m=max(m,np.hypot(*(q(k+1)-q(k))))
    return m*PX
def garnish(f):
    g=lambda f:2.54*(1-float(sm(334,360,f)));v=lambda f:2.54*(1-float(sm(342,372,f)))
    a=abs(g(f+1/14)-g(f)) if g(f)<2.2 else 0;b=abs(v(f+1/14)-v(f)) if v(f)<2.2 else 0
    return max(a,b)*PX*1.1
def other(f): # threads, bubbles, ripples; px per 1/14 frame
    return (4.5 if 145<=f<268 else 5. if f>281 else 0)/14
def make(FAST=7.,CALM=4.5,SCR=17.):
    out=[0];flags=[];k=0;end=413*14
    while k<end:
        a=b=0;n=k
        while n<end:
            f=n/14;a2=a+max(ice(n+14),garnish(f));b2=b+other(f)
            unit=7 if 143<=f<270 else 1
            if n>k and (n-k)%unit==0 and (a2>FAST or b2>CALM or scroll((n+1)/14)-scroll(k/14)>SCR):break
            a,b=a2,b2;n+=1
        n=max(n,k+(7 if 143<=k/14<270 else 2))
        if 143<=k/14<270:n=(n//7)*7
        n=min(n,end);flags.append(int(a>3.2));out.append(n);k=n
    return [x/14 for x in out],flags
if __name__=='__main__':
    t,fl=make();print(len(t),sum(fl));h=np.histogram(t,[0,22,61,79,125,151,262,287,319,343,373,403,414])[0];print(h,'max scroll step',np.diff([scroll(x) for x in t]).max());json.dump({'t':t,'fast':fl},open('/home/user/work/plan.json','w'))

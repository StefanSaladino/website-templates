"""Takes the sampling noise out of how see-through each point is, without moving an edge: it averages only neighbours that look alike in the (already clean) colours."""
import numpy as np,numba as nb,cv2
@nb.njit(fastmath=True)
def _run(al,m,c,R,sc,sa,ss,todo):
    H,W=al.shape;o=al.copy()
    for y in range(H):
        for x in range(W):
            if not todo[y,x]:continue
            s=0.;n=0.
            for j in range(max(0,y-R),min(H,y+R+1)):
                for i in range(max(0,x-R),min(W,x+R+1)):
                    d=(c[j,i,0]-c[y,x,0])**2+(c[j,i,1]-c[y,x,1])**2+(c[j,i,2]-c[y,x,2])**2
                    w=np.exp(-d*sc-(m[j,i]-m[y,x])**2*sa-((j-y)**2+(i-x)**2)*ss);s+=w*al[j,i];n+=w
            o[y,x]=s/n
    return o
def still(al,c,k=1.,R=5):
    """al: see-through amount, c: premultiplied colours, both straight from the render; k: picture width over 448"""
    al=al.astype(np.float32);g=np.sqrt(np.clip(c,0,1)).astype(np.float32);m=cv2.medianBlur(al,5);m=cv2.medianBlur(m,3)
    busy=cv2.dilate(np.abs(al-cv2.blur(al,(5,5))),np.ones((3,3)))>.004
    a=_run(al,m,g,R,1/(2*.035**2),1/(2*.10**2),1/(2*2.6**2),busy);return _run(a,a,g,3,1/(2*.03**2),1/(2*.06**2),1/(2*1.6**2),busy).astype(np.float64)

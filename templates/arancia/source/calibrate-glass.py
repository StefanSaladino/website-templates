"""A05.2.3: photo-calibrated convex collision proxies, not a fluid simulation.
Usage: python calibrate-glass.py glass-cutout.png OUTPUT (numpy scipy Pillow).
"""
import json,sys
from pathlib import Path
import numpy as np
from scipy.spatial import ConvexHull
from scipy.ndimage import label
from PIL import Image,ImageDraw

ICE=[
 ('upper',0,17,[(.41,.105),(.57,.004),(.67,.054),(.86,.12),(.95,.18),(.95,.25),(.84,.30),(.64,.304),(.40,.26),(.29,.225)]),
 ('upper-middle',-4,17,[(.19,.29),(.30,.242),(.48,.25),(.69,.286),(.80,.32),(.78,.40),(.69,.435),(.46,.42),(.19,.44),(.14,.39),(.15,.34)]),
 ('rear-left',-12,12,[(.11,.48),(.23,.45),(.39,.48),(.49,.56),(.45,.65),(.24,.67),(.12,.62),(.09,.56)]),
 ('right',-7,13,[(.62,.402),(.78,.43),(.91,.405),(.94,.44),(.94,.63),(.88,.70),(.70,.687),(.55,.64),(.49,.52)]),
 ('front-center',15,12,[(.19,.447),(.32,.409),(.43,.385),(.50,.40),(.58,.446),(.57,.475),(.68,.52),(.73,.565),(.62,.615),(.47,.61),(.34,.56),(.23,.51)]),
 ('base',0,21,[(.11,.80),(.16,.732),(.25,.68),(.45,.67),(.64,.69),(.78,.73),(.85,.79),(.88,.846),(.76,.88),(.28,.886),(.12,.86)])]
R=33.; RBASE=31.; RIM=.137; FLOOR=.885; PXMM=66/.91; ASPECT=1503/665
HEIGHT=(FLOOR-RIM)*PXMM*ASPECT

def radius(y): return RBASE+(R-RBASE)*np.clip(y/HEIGHT,0,1)
def xy(uv):
    uv=np.asarray(uv);return np.column_stack(((uv[:,0]-.5)*PXMM,(FLOOR-uv[:,1])*PXMM*ASPECT))
def mesh(poly,z0,d):
    p=xy(poly);mid=p.mean(axis=0);rings=[]
    for frac,shrink in [(-1,.50),(-.60,.87),(0,1),(.60,.87),(1,.50)]:
        q=mid+(p-mid)*shrink;x,y=q.T
        lim=np.sqrt(np.maximum(0,(radius(y)-.4)**2-x*x))
        z=np.where(y<=HEIGHT,np.clip(z0+frac*d,-lim,lim),z0+frac*d)
        rings.append(np.column_stack((x,y,z)))
    v=np.concatenate(rings);return v,ConvexHull(v)
def hits(points,eq):
    return np.max(points@eq[:,:3].T+eq[:,3],axis=1)<=1e-7
def build(source,out):
    out.mkdir(parents=True,exist_ok=True);image=Image.open(source).convert('RGBA');assert abs(image.height/image.width-ASPECT)<.03
    objects=[];hulls=[];obj=[];offset=1
    for name,z,d,poly in ICE:
        v,h=mesh(poly,z,d);hulls.append(h.equations);faces=h.simplices.copy()
        for k,face in enumerate(faces):
            a,b,c=v[face]
            if np.dot(np.cross(b-a,c-a),h.equations[k,:3])<0: faces[k]=face[::-1]
        objects.append({'name':name,'vertices_mm':v.round(4).tolist(),'faces':faces.tolist(),'planes':h.equations.round(8).tolist(),'volume_ml':round(h.volume/1000,2),'source_outline':poly})
        obj.append('o '+name);obj.extend('v %.5f %.5f %.5f'%tuple(p/1000) for p in v);obj.extend('f %d %d %d'%tuple(f+offset) for f in faces);offset+=len(v)
    (out/'ice-colliders.obj').write_text('\n'.join(obj)+'\n')
    n=96;theta=np.linspace(0,2*np.pi,n,endpoint=False);vv=np.vstack([np.column_stack((r*np.cos(theta),np.full(n,y),r*np.sin(theta))) for r,y in [(RBASE,0),(R,HEIGHT)]])/1000
    faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)];faces.append(tuple(reversed(range(n))))
    (out/'glass-interior.obj').write_text('o open_glass\n'+'\n'.join('v %.7f %.7f %.7f'%tuple(p) for p in vv)+'\n'+'\n'.join('f '+' '.join(str(k+1) for k in f) for f in faces)+'\n')
    step=2.;axis=np.arange(-32,33,step);ys=np.arange(1,HEIGHT,step)
    X,Y,Z=np.meshgrid(axis,ys,axis,indexing='ij');points=np.column_stack([X.ravel(),Y.ravel(),Z.ravel()]);inside=(X*X+Z*Z<radius(Y)**2)
    count=np.zeros(len(points),np.uint8)
    for eq in hulls: count+=hits(points,eq)
    count=count.reshape(X.shape);void=inside&(count==0);lab,num=label(void);top=np.unique(lab[:,-1,:]);top=top[top>0];connected=void&np.isin(lab,top)
    probes=[]
    for x in [-20,-10,0,10,20]:
        for z in [-15,0,15]:
            ray=np.column_stack((np.full(180,x),np.linspace(HEIGHT+40,0,180),np.full(180,z)));first=[]
            for i,eq in enumerate(hulls):
                h=np.flatnonzero(hits(ray,eq))
                if len(h):first.append((int(h[0]),i))
            probes.append({'x_mm':x,'z_mm':z,'first_hit':ICE[min(first)[1]][0] if first else 'floor'})
    metrics={'voxel_mm':step,'empty_glass_ml':round(inside.sum()*step**3/1000,1),'ice_union_in_glass_ml':round((inside&(count>0)).sum()*step**3/1000,1),'free_capacity_ml':round(void.sum()*step**3/1000,1),'top_connected_void_percent':round(100*connected.sum()/void.sum(),2),'overlap_ml':round((inside&(count>1)).sum()*step**3/1000,1),'probe_hits':probes}
    assert metrics['top_connected_void_percent']>98 and metrics['free_capacity_ml']>150
    assert sum(p['first_hit']!='floor' for p in probes)>=8
    data={'units':'mm','axis':'x right, y up, z toward camera','glass':{'rim_height_mm':HEIGHT,'rim_radius_mm':R,'base_radius_mm':RBASE,'open_top':True},'ice':objects,'checks':metrics,'limitations':'Inferred depth, overlapping convex proxies, static ice. No solved fluid motion or verified collision dynamics.'}
    (out/'colliders.json').write_text(json.dumps(data,indent=2)+'\n');(out/'checks.json').write_text(json.dumps(metrics,indent=2)+'\n')
    image.thumbnail((420,950));w,h=image.size;panel=Image.new('RGB',(w*2+72,h+80),(62,9,15));panel.paste(image,(16,52),image);panel.paste(image,(w+56,52),image);draw=ImageDraw.Draw(panel);draw.text((16,20),'SOURCE CUTOUT',fill='white');draw.text((w+56,20),'COLLISION PROJECTION',fill='white')
    colors=['#ffae42','#60d5ff','#b7df6c','#ff88a0','#d8aaff','#ffe68c']
    for i,(_,_,_,poly) in enumerate(ICE):
        p=[(w+56+x*w,52+y*h) for x,y in poly];draw.line(p+[p[0]],fill=colors[i],width=3);a=np.mean(p,axis=0);draw.text(tuple(a),str(i+1),fill='black',stroke_width=2,stroke_fill=colors[i])
    panel.save(out/'collision-proof.jpg',quality=93);print(json.dumps(metrics,indent=2))
if __name__=='__main__':build(Path(sys.argv[1]),Path(sys.argv[2]))

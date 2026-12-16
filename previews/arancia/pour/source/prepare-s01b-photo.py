"""Project actual isolated ice optical detail within calibrated hulls.
Still-only comparative proof; no shape/physics replacement or new motion.
"""
from pathlib import Path
import sys,subprocess,importlib.util
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
root,assets,raw=map(Path,sys.argv[1:]); p=root/'previews/arancia/pour/source';raw.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(p/'prepare-s01b-optics.py'),str(p)],check=True)
# Preserve the color and contrast of the actual ice image. Extend only
# valid interior samples to prevent transparent edges becoming dark seams.
im=Image.open(assets/'ice.webp').convert('RGBA');a=np.asarray(im);mask=a[:,:,3]>235
ys,xs=np.where(mask);x0,x1=np.quantile(xs,[.008,.992]).astype(int);y0,y1=np.quantile(ys,[.008,.992]).astype(int)
a=a[y0:y1+1,x0:x1+1];valid=a[:,:,3]>235
idx=distance_transform_edt(~valid,return_distances=False,return_indices=True)
filled=a[idx[0],idx[1]].copy();filled[:,:,3]=255
Image.fromarray(filled).resize((1024,1024),Image.Resampling.LANCZOS).save(raw/'ice-photo.png')
# Local hull coordinates retain the original calibrated object identities.
spec=importlib.util.spec_from_file_location('cal',root/'templates/arancia/source/calibrate-glass.py');cal=importlib.util.module_from_spec(spec);spec.loader.exec_module(cal)
rows=[]
for _,z,d,poly in cal.ICE:
    v,_=cal.mesh(poly,z,d);v=v/cal.R;v-=v.mean(axis=0)
    q=np.column_stack((v[:,0],v[:,1]-.12*v[:,2]));lo=q.min(axis=0);hi=q.max(axis=0)
    rows.append('{'+','.join(f'{f:.9f}f' for f in [*lo,*hi])+'}')
header='static constexpr float photoBounds[6][4]={'+','.join(rows)+'};\n'
def patch(s,a,b):
    assert s.count(a)==1,(a[:90],s.count(a));return s.replace(a,b)
s=(p/'s01b-dry.generated.cpp').read_text();s=patch(s,'Image s01bIceDetail,s01bStreamDetail;','Image s01bIceDetail,s01bStreamDetail,s01bIcePhoto;\n'+header)
s=patch(s,'bool imageIce=false;','bool imageIce=false; int photoMode=0;')
s=patch(s,'    V highball(float x,float y,V bg){',r'''    V photoIce(V p,V n,V ray,V behind,int body){
        const float* b=photoBounds[body];
        float u=sat((p.x-b[0])/(b[2]-b[0]));
        float v=1-sat((p.y-.12f*p.z-b[1])/(b[3]-b[1]));
        // Different stable orientations for the six bodies; no time flicker.
        if(body&1)u=1-u;
        if(body==2||body==4){float a=u;u=v;v=1-a;}
        if(body==5)v=1-v;
        V source=s01bIcePhoto.sample(1+1021*u,1+1021*v);
        float lum=.2126f*source.x+.7152f*source.y+.0722f*source.z;
        V neutral=mix(source,V{lum,lum,lum},.78f);
        float keyFace=powf(sat(dot(unit(n),unit(V{-.52f,.58f,.63f}))),3.f);
        V optics=assetIce(p,n,ray,behind,body);
        // Baked photo detail is not physical transmission. Retain a portion
        // of scene-dependent refraction and vary photo contribution only.
        V texture=mix(neutral*.82f,behind*V{.96f,.98f,1.0f},.18f);
        texture=texture*(.87f+.16f*keyFace);
        float amount=photoMode==5?.58f:.82f;
        return mix(optics,texture,amount);
    }
    V highball(float x,float y,V bg){''')
s=patch(s,'if(which>=0)c=imageIce?assetIce(p,n,unit(ray),c,which):ice(p,n,unit(ray),c,0.f);','if(which>=0)c=photoMode?photoIce(p,n,unit(ray),c,which):imageIce?assetIce(p,n,unit(ray),c,which):ice(p,n,unit(ray),c,0.f);')
(p/'s01b-photo-dry.generated.cpp').write_text(s)
s=(p/'s01b-native.generated.cpp').read_text();s=patch(s,'#include "s01b-dry.generated.cpp"','#include "s01b-photo-dry.generated.cpp"');s=patch(s,'stamp=time;imageIce=(mode==3||mode==4);','stamp=time;imageIce=(mode==3||mode==4);photoMode=mode>=5?mode:0;');s=patch(s,'mode==2||mode==4','mode==2||mode==4||mode>=5');s=patch(s,'texture>4','texture>6');s=patch(s,'    s01bIceDetail.load(dir+"ice-detail.rgba",512,512);','    s01bIceDetail.load(dir+"ice-detail.rgba",512,512);\n    s01bIcePhoto.load(dir+"ice-photo.rgba",1024,1024);');(p/'s01b-photo.generated.cpp').write_text(s)

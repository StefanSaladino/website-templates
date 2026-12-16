"""S01B: test the exact registered highball reference, not a repeated cube image.
The reference is sampled only at existing hull hits. Static dry proof, not a
solution for moving ice, full glass transmission, or physical flow.
"""
from pathlib import Path
import sys,subprocess
from PIL import Image
root,assets,raw=map(Path,sys.argv[1:]);p=root/'previews/arancia/pour/source'
subprocess.run([sys.executable,str(p/'prepare-s01b-photo.py'),str(root),str(assets),str(raw)],check=True)
im=Image.open(assets/'Ice-Filled Highball Glass Cutout.png').convert('RGBA')
assert im.size==(986,1595)
im.crop((161,44,826,1547)).save(raw/'highball-reference.png')
def patch(s,a,b):
    assert s.count(a)==1,(a[:90],s.count(a));return s.replace(a,b)
s=(p/'s01b-photo-dry.generated.cpp').read_text();s=patch(s,'s01bStreamDetail,s01bIcePhoto;','s01bStreamDetail,s01bIcePhoto,s01bReference;')
s=patch(s,'        const float* b=photoBounds[body];',r'''        if(photoMode>=7){
            V world=p+dryHulls[body].center;
            // Invert the original calibration: x in radii; y above glass foot.
            float u=.5f+.455f*world.x;
            float v=.885f-(world.y-.45f)*.455f/(1503.f/665.f);
            float a=0;
            V ref=s01bReference.sample(u*665.f,v*1503.f,&a);
            float lum=.2126f*ref.x+.7152f*ref.y+.0722f*ref.z;
            V neutral=mix(ref,V{lum,lum,lum},.68f);
            // Reference photo provides the actual internal ice contrast, while
            // the geometry supplies coverage and scene-dependent reflection.
            V optics=assetIce(p,n,ray,behind,body);
            V photo=mix(neutral*.98f,behind,.09f);
            float weight=(photoMode==7?.75f:.94f)*a;
            return mix(optics,photo,weight);
        }
        const float* b=photoBounds[body];''')
(p/'s01b-ref-dry.generated.cpp').write_text(s)
s=(p/'s01b-photo.generated.cpp').read_text();s=patch(s,'#include "s01b-photo-dry.generated.cpp"','#include "s01b-ref-dry.generated.cpp"');s=patch(s,'texture>6','texture>8');s=patch(s,'    s01bIcePhoto.load(dir+"ice-photo.rgba",1024,1024);','    s01bIcePhoto.load(dir+"ice-photo.rgba",1024,1024);\n    s01bReference.load(dir+"highball-reference.rgba",665,1503);');(p/'s01b-ref.generated.cpp').write_text(s)

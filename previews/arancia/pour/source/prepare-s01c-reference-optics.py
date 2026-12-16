"""S01C: native photographic highball appearance, separate from collision hulls.
Static dry/first-stream optical proof. No new physics or approved motion.
Usage: python prepare-s01c-reference-optics.py ROOT ASSET_DIR RAW_DIR
ASSET_DIR: prepared stream-uv.png, ice-detail.png, original highball PNG.
"""
from pathlib import Path
import sys,subprocess,importlib.util,hashlib,json
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,binary_fill_holes
root,assets,raw=map(Path,sys.argv[1:]);p=root/'previews/arancia/pour/source';raw.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(p/'prepare-s01b-optics.py'),str(p)],check=True)
source=assets/'Ice-Filled Highball Glass Cutout.png'
im=Image.open(source).convert('RGBA');assert im.size==(986,1595)
ref=im.crop((161,44,826,1547));w,h=ref.size
ref.save(raw/'highball-reference.png')
a=np.asarray(ref,dtype=np.float32)/255
lum=a[:,:,:3]@np.array([.2126,.7152,.0722],np.float32)
alpha=a[:,:,3]
# These are photographic appearance regions, not new collision volumes.
# Fit outlines to the actual source silhouette. Expand/round within the
# image, rather than rasterizing sparse planar hull intersections.
# Coordinates are in the same cropped image UV as calibrate-glass.py.
regions=[[(.40,.118),(.57,.002),(.67,.052),(.85,.118),(.94,.19),(.94,.25),(.84,.30),(.64,.309),(.40,.268),(.28,.228)],[(.16,.32),(.27,.253),(.45,.255),(.65,.288),(.80,.33),(.77,.40),(.68,.447),(.44,.428),(.20,.445),(.13,.392)],[(.11,.48),(.23,.45),(.39,.48),(.49,.56),(.45,.65),(.26,.68),(.11,.63),(.085,.56)],[(.58,.403),(.78,.428),(.91,.405),(.94,.44),(.94,.63),(.88,.705),(.70,.688),(.55,.64),(.49,.52)],[(.19,.447),(.32,.408),(.43,.383),(.50,.4),(.58,.445),(.57,.475),(.68,.52),(.73,.565),(.62,.615),(.47,.61),(.34,.56),(.23,.51)],[(.10,.80),(.16,.732),(.25,.674),(.45,.665),(.64,.685),(.78,.727),(.85,.79),(.88,.846),(.76,.881),(.28,.886),(.12,.86)]]
mask=Image.new('L',(w,h));draw=ImageDraw.Draw(mask)
for poly in regions:draw.polygon([(x*w,y*h) for x,y in poly],fill=255)
# The connected appearance layer preserves photographic contact and internal
# boundaries; feathered envelope supplies a distinct optical weighting only.
seed=np.asarray(mask,dtype=np.float32)/255
# Edge-guided local regression keeps real photographic contours sharper
# than the broad feather alone. Luma is only a guide, not a depth map.
g=lambda x:gaussian_filter(x,5)
mi,mp=g(lum),g(seed)
coef=(g(lum*seed)-mi*mp)/(g(lum*lum)-mi*mi+.003)
ice=np.clip(g(coef)*lum+g(mp-coef*mi),0,1)*alpha
low=gaussian_filter(lum*alpha,12)/np.maximum(.001,gaussian_filter(alpha,12))
detail=np.clip((lum-low)*2.8+.5,0,1)
# Pack ice weight, local contrast, and luma into a non-color optical map.
Image.fromarray(np.uint8(np.clip(np.stack([ice,detail,lum,alpha],axis=-1),0,1)*255+.5),'RGBA').save(raw/'highball-optics.png')
for name in ['stream-uv','ice-detail']:
    img=Image.open(assets/(name+'.png')).convert('RGBA');(raw/(name+'.rgba')).write_bytes(img.tobytes())
for name in ['highball-reference','highball-optics']:
    (raw/(name+'.rgba')).write_bytes(Image.open(raw/(name+'.png')).convert('RGBA').tobytes())
def patch(s,a,b):
    assert s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b)
s=(p/'s01b-dry.generated.cpp').read_text();s=patch(s,'Image s01bIceDetail,s01bStreamDetail;','Image s01bIceDetail,s01bStreamDetail,s01cReference,s01cOptics;')
s=patch(s,'    bool imageIce=false;','    bool imageIce=false; int referenceMode=0;')
s=patch(s,'    V highball(float x,float y,V bg){',r'''    V referenceHighball(float x,float y,V bg){
        // Exact inverse of original photographic calibration.
        // Render appearance is independent of the coarse collision mesh.
        float u=.5f+.455f*x;
        float v=.885f-(y-.45f)*.455f/(1503.f/665.f);
        float alpha=0;
        V source=s01cReference.sample(u*665.f,v*1503.f,&alpha);
        if(alpha<.003f)return bg;
        V data=s01cOptics.sample(u*665.f,v*1503.f);
        float ice=sat(data.x/255.f),l=data.z/255.f,detail=(data.y/255.f-.5f)*2.f;
        float wall=s(.89f,1.f,fabsf(x));
        float foot=s(.48f,.12f,y);
        float top=s(4.30f,4.12f,y)*s(3.98f,4.13f,y);
        // The source's broad white background is not a white glass wall.
        // Recover transparent studio transmission, dark refracted contours,
        // and the actual glass's photographic rim/base/strip reflections.
        float dark=powf(sat(1-l),1.6f);
        float glint=s(.76f,.995f,l)*max(wall,max(foot,top));
        float local=max(0.f,detail);
        V clear=bg*(1-.66f*dark)+keyLight*(.46f*glint+.16f*local);
        clear=mix(clear,source*V{.87f,.82f,.80f},.44f*max(wall,foot));
        // Retain actual connected ice forms and internal optical contrast.
        // Scene color still transmits; this is a calibrated photographic
        // approximation, not a measured dielectric decomposition.
        float contrast=referenceMode==2?.83f:referenceMode==3?.71f:.62f;
        V photo=source*V{.97f,.95f,.91f};
        V transmitted=bg*V{.91f,.84f,.79f};
        V cube=mix(transmitted,photo,contrast);
        cube=cube*(1-.19f*max(0.f,-detail))+keyLight*(.085f*local);
        // Use an edge mask, not individual clipped hulls. No pasted repeated
        // cube sprites. This view is locked to the reference camera.
        V c=mix(clear,cube,ice);
        return mix(bg,c,alpha);
    }
    V highball(float x,float y,V bg){
        if(referenceMode)return referenceHighball(x,y,bg);''')
(p/'s01c-dry.generated.cpp').write_text(s)
s=(p/'s01b-native.generated.cpp').read_text();s=patch(s,'#include "s01b-dry.generated.cpp"','#include "s01c-dry.generated.cpp"');s=patch(s,'stamp=time;imageIce=(mode==3||mode==4);','stamp=time;imageIce=(mode==3||mode==4);referenceMode=mode>=5?mode-4:0;');s=patch(s,'mode==2||mode==4','mode==2||mode==4||mode>=5');s=patch(s,'texture>4','texture>7');s=patch(s,'    s01bIceDetail.load(dir+"ice-detail.rgba",512,512);','    s01bIceDetail.load(dir+"ice-detail.rgba",512,512);\n    s01cReference.load(dir+"highball-reference.rgba",665,1503);\n    s01cOptics.load(dir+"highball-optics.rgba",665,1503);');(p/'s01c-native.generated.cpp').write_text(s)
meta={'source_sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'crop':[161,44,826,1547],'optical_map_channels':['ice appearance weight','signed local contrast','luminance','source alpha'],'collision_geometry_changed':False,'visual_geometry':'connected photographic appearance envelope; edge-guided rounded regions','limitations':['Fixed reference camera','No simulated ice movement or liquid fill','Optical separation inferred from a single image; not measured transmission','No visual approval']}
(raw/'reference-optics.json').write_text(json.dumps(meta,indent=2)+'\n')

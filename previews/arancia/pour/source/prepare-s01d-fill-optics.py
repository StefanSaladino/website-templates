"""S01D fixed-camera fill-material study on S01C reference optics.
Input: generated S01C source and prepared RGBA maps. Heights in mm.
Analytic projected cylinder, NOT a new fluid solve or moving ice render.
"""
from pathlib import Path
import sys
p=Path(sys.argv[1])
def patch(s,a,b):
    assert s.count(a)==1,(a[:90],s.count(a));return s.replace(a,b)
s=(p/'s01c-dry.generated.cpp').read_text()
s=patch(s,'int referenceMode=0;','int referenceMode=0; float level=footH,fluidPhase=0; int fillStyle=0;')
s=patch(s,'        V c=mix(clear,cube,ice);\n        return mix(bg,c,alpha);',r'''        V c=mix(clear,cube,ice);
        if(level>footH+.0001f){
            // Integrate liquid thickness along the projected cylinder ray.
            // The .17 slope is inherited from the dry highball projection.
            float r=.94f+.035f*s(footH,rimH,y);
            if(fabsf(x)<r){
                float z=sqrtf(max(0.f,r*r-x*x));
                float h=level+.009f*sin(7*x+fluidPhase*5)+.004f*sin(17*x-fluidPhase*8);
                float low=max(-z,(footH-y)/.17f);
                float high=min(z,(h-y)/.17f);
                float path=max(0.f,high-low);
                float depth=s(0,.045f,path);
                if(path>0){
                    // Approximate ice front depth using photographic region
                    // weights, not the alpha mask as liquid geometry.
                    float localPath=path*mix(1.f,.48f,ice);
                    V tr={expf(-.24f*localPath),expf(-1.25f*localPath),expf(-2.7f*localPath)};
                    float backlight=.65f+.35f*bell((x+.35f)*1.8f);
                    V body=(fillStyle?V{184,43,8}:V{215,79,9})*backlight;
                    V colored=c*tr+body*(V{1,1,1}-tr);
                    // Re-introduce some neutral ice facet highlights, and
                    // near-wall reflections that are in front of the drink.
                    float facet=max(0.f,detail)*ice;
                    colored=colored+keyLight*(.13f*facet+.22f*glint*wall);
                    if(fillStyle){
                        // Wet ice loses some diffuse white frost while sharp
                        // source-image facets remain visible through the drink.
                        float wetIce=ice*depth;
                        float sparkle=s(.74f,.99f,l)*s(.10f,.65f,local);
                        colored=mix(colored,colored*V{.96f,.91f,.87f},.28f*wetIce);
                        colored=mix(colored,source*V{1.f,.94f,.87f},.30f*wetIce*sparkle);
                    }
                    c=mix(c,colored,depth);
                    // Deterministic small bubbles within the liquid volume;
                    // not a full-image carbonation sprite or opaque overlay.
                    float bubble=(.27f*bubbles(x,y,17,.24f,47)+.18f*bubbles(x,y,29,.39f,76))*depth;
                    c=c+keyLight*(bubble*(.6f+.4f*(1-ice)));
                }
                // Front/back edges of the same projected free surface.
                // The far edge is occluded by the photographed ice region.
                float front=h-.17f*z,back=h+.17f*z;
                float frontLine=bell((y-front)*110)*s(.03f,.10f,z);
                float backLine=bell((y-back)*85)*(1-ice)*s(.03f,.10f,z);
                float baseClear=s(footH-.01f,footH+.04f,y);
                c=mix(c,V{113,30,7},.15f*frontLine*baseClear);
                c=c+keyLight*baseClear*(.18f*frontLine+.12f*backLine);
            }
        }
        return mix(bg,c,alpha);''')
(p/'s01d-dry.generated.cpp').write_text(s)
s=(p/'s01c-native.generated.cpp').read_text();s=patch(s,'#include "s01c-dry.generated.cpp"','#include "s01d-dry.generated.cpp"');s=patch(s,'if(argc!=5)return 2;','if(argc!=7)return 2;');s=patch(s,'    StreamProof scene(w);vector<unsigned char> rgb(w*w*3);','    StreamProof scene(w);vector<unsigned char> rgb(w*w*3);\n    float mm=atof(argv[5]);if(mm<14.85f-.001f||mm>137.445f)return 2;scene.level=mm/33.f;scene.fluidPhase=stamp;scene.fillStyle=atoi(argv[6]);');(p/'s01d-native.generated.cpp').write_text(s)

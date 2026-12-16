"""Prepare an isolated R05B live/recorded parity study from the tested R04B
artifact. Films must be generated from this shader, not inherited from D3.
"""
from pathlib import Path
import json,sys
root,artifact,macro_artifact=map(Path,sys.argv[1:])
def patch(t,a,b):
    assert t.count(a)==1,(a[:100],t.count(a))
    return t.replace(a,b)
s=(artifact/"sea-r05a.js").read_text()
# Preserve the exact held opening. During the approach, feather the bright
# outer background more broadly without reducing contrast on the glass.
s=patch(s,"texture(product,clamp(uv,0.,1.)).rgb,S(0.,.06,margin)","texture(product,clamp(uv,0.,1.)).rgb,S(0.,mix(.06,.18,S(.08,.55,T)),margin)")
# Prevent the macro texture from being initialized prematurely at 512px.
s=patch(s,"vec3 deep=waterDark*vec3(.42,.77,1.04);","vec3 deep=waterDark*vec3(.58,.90,1.10);")
s=patch(s,"vec3 shallow=waterMid*vec3(.76,1.04,1.07);","vec3 shallow=waterMid*vec3(.88,1.12,1.15);")
s=patch(s,"c+=waterHighlight*light*.065*exp(-depth*.64);","c+=waterHighlight*light*.095*exp(-depth*.64);")
s=patch(s,"  const film=null // R04B diagnostic: no mismatched D3 video fallback","  const film=coast.querySelector('video')")
s=patch(s,"    const src=portrait?'swell-tall-d3.mp4?v=1':'swell-wide-d3.mp4?v=1'","""    const base=portrait?'swell-tall-r05b':'swell-wide-r05b'
    const h264=film.canPlayType('video/mp4; codecs="avc1.640028"')
    const vp9=film.canPlayType('video/webm; codecs="vp9"')
    const codec=h264?'mp4':vp9?'webm':null
    if(!codec){bad=true;return}
    const src=base+'.'+codec+'?v=2'""")
# The calibration is written by the actual full-page film renderer and
# injected before use. Both values describe source viewport coordinates.
s=patch(s,"    const aspect=tall?.5:1.6\n    const fill=Math.max(h,w/aspect)\n    const k=ease(.31,1.17,seconds)\n    const filmHeight=mix(gate.size/(tall?.47:.88),fill,k)\n    const filmWidth=filmHeight*aspect\n    const x=mix(gate.x,w*.5,k)-filmWidth*mix(tall?.693529412:.833235294,.5,k)\n    const y=mix(gate.y,h*.5,k)-filmHeight*mix(tall?.44:.7944,.5,k)","""    const q=window.ARANCIA_R05B_FILM_GATES?.[tall?'tall':'wide']
    if(!q)return
    const aspect=q.width/q.height
    const fill=Math.max(h,w/aspect)
    // At t=0 exactly align source plate scale and foot; by full
    // submersion, the film fills the viewport and is centered.
    const k=ease(.68,1.89,seconds)
    const startHeight=gate.size/q.size*q.height
    const filmHeight=mix(startHeight,fill,k)
    const filmWidth=filmHeight*aspect
    const x=mix(gate.x-q.x/q.width*filmWidth,(w-filmWidth)*.5,k)
    const y=mix(gate.y-q.y/q.height*filmHeight,(h-filmHeight)*.5,k)""")
# Preserve held frame while decoder starts and only reveal a playable film.
# resize(box) sets the actual gate before placing the recorded film.
# Do not place the film earlier while the gate may still be undefined.
s=patch(s,"if(recorded&&seconds<1.27)placeFilm()","if(recorded&&seconds<1.90)placeFilm()")
# Explicit film mode must work even if the macro has not loaded yet.
s=patch(s,"    if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return","    if(ready||failed||reduced.matches)return\n    if(mode==='film'&&!render){failed=true;return}\n    if(!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return")
s=patch(s,"      if(mode==='film'&&!render){failed=true;return}\n","")
s=patch(s,"        if(film.readyState>0)film.currentTime=0\n        playFilm()","        film.hidden=false\n        if(film.readyState>0)film.currentTime=0\n        playFilm()")
s=patch(s,"held=shown>seconds?0:held+dt","held=shown>seconds?0:held+Math.max(0,dt)")
s=patch(s,"}else if(bad||held>1.65){","}else if(bad||held>8){")
s=patch(s,"    try{film.play()?.catch(e=>{if(e.name!=='AbortError'&&recorded)bad=true})}catch{bad=true}","    try{film.play()?.catch(e=>{if(e.name!=='AbortError'&&recorded){console.warn('Sea film play failed',e.name,e.message);bad=true}})}catch(e){console.warn('Sea film play failed',e.message);bad=true}")
s=patch(s,"  if(film)film.addEventListener('error',()=>{bad=true})","  if(film)film.addEventListener('error',()=>{console.warn('Sea film decode failed',film.error?.code,film.error?.message,film.currentSrc);bad=true})")
(root/"sea-r05b.js").write_text(s)
html=(artifact/"r05a.html").read_text().replace("r05a-controller","r05b-controller").replace("sea-r05a","sea-r05b").replace("R05A underwater lighting study","R05B integrated coastal study").replace("r05a-lighting-study-1","r05b-integrated-study-1")
html=patch(html,'<script src="sea-r05b.js?v=1"></script>','<script src="r05b-film-gates.js?v=1"></script>\n<script src="sea-r05b.js?v=1"></script>')
(root/"r05b.html").write_text(html)
(root/"r05b-controller.js").write_text((artifact/"r05a-controller.js").read_text().replace("R05A","R05B"))
(root/"r04b-macro.webp").write_bytes((macro_artifact/"r04b-macro.webp").read_bytes())
# Default empty only during the live capture phase; populated before tests.
(root/"r05b-film-gates.js").write_text("window.ARANCIA_R05B_FILM_GATES={}\n")
print("R05B same-shader responsive fallback prepared.")

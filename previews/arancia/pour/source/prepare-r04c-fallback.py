"""Prepare an isolated R04C live/recorded parity study from the tested R04B
artifact. Films must be generated from this shader, not inherited from D3.
"""
from pathlib import Path
import json,sys
root,artifact=map(Path,sys.argv[1:])
def patch(t,a,b):
    assert t.count(a)==1,(a[:100],t.count(a))
    return t.replace(a,b)
s=(artifact/"sea-r04b.js").read_text()
# Preserve the exact held opening. During the approach, feather the bright
# outer background more broadly without reducing contrast on the glass.
s=patch(s,"texture(product,clamp(uv,0.,1.)).rgb,S(0.,.06,margin)","texture(product,clamp(uv,0.,1.)).rgb,S(0.,mix(.06,.18,S(.08,.55,T)),margin)")
# Prevent the macro texture from being initialized prematurely at 512px.
s=patch(s,"if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth)return","if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return")
s=patch(s,"  const film=null // R04B diagnostic: no mismatched D3 video fallback","  const film=coast.querySelector('video')")
s=patch(s,"    const src=portrait?'swell-tall-d3.mp4?v=1':'swell-wide-d3.mp4?v=1'","    const src=portrait?'swell-tall-r04c.mp4?v=1':'swell-wide-r04c.mp4?v=1'")
# The calibration is written by the actual full-page film renderer and
# injected before use. Both values describe source viewport coordinates.
s=patch(s,"    const aspect=tall?.5:1.6\n    const fill=Math.max(h,w/aspect)\n    const k=ease(.31,1.17,seconds)\n    const filmHeight=mix(gate.size/(tall?.47:.88),fill,k)\n    const filmWidth=filmHeight*aspect\n    const x=mix(gate.x,w*.5,k)-filmWidth*mix(tall?.693529412:.833235294,.5,k)\n    const y=mix(gate.y,h*.5,k)-filmHeight*mix(tall?.44:.7944,.5,k)","""    const q=window.ARANCIA_R04C_FILM_GATES?.[tall?'tall':'wide']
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
s=patch(s,"    if(film)film.hidden=!recorded","    if(film)film.hidden=!recorded\n    if(recorded)placeFilm()")
s=patch(s,"if(recorded&&seconds<1.27)placeFilm()","if(recorded&&seconds<1.90)placeFilm()")
# Explicit film mode must work even if the macro has not loaded yet.
s=patch(s,"    if(ready||failed||reduced.matches||!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return","    if(ready||failed||reduced.matches)return\n    if(mode==='film'&&!render){failed=true;return}\n    if(!shore.naturalWidth||!glass.naturalWidth||!macro?.naturalWidth)return")
s=patch(s,"      if(mode==='film'&&!render){failed=true;return}\n","")
s=patch(s,"        if(film.readyState>0)film.currentTime=0\n        playFilm()","        film.hidden=false\n        if(film.readyState>0)film.currentTime=0\n        playFilm()")
s=patch(s,"held=shown>seconds?0:held+dt","held=shown>seconds?0:held+Math.max(0,dt)")
s=patch(s,"}else if(bad||held>1.65){","}else if(bad||held>8){")
s=patch(s,"    try{film.play()?.catch(e=>{if(e.name!=='AbortError'&&recorded)bad=true})}catch{bad=true}","    try{film.play()?.catch(e=>{if(e.name!=='AbortError'&&recorded){console.warn('Sea film play failed',e.name,e.message);bad=true}})}catch(e){console.warn('Sea film play failed',e.message);bad=true}")
s=patch(s,"  if(film)film.addEventListener('error',()=>{bad=true})","  if(film)film.addEventListener('error',()=>{console.warn('Sea film decode failed',film.error?.code,film.error?.message,film.currentSrc);bad=true})")
(root/"sea-r04c.js").write_text(s)
html=(artifact/"r04b.html").read_text().replace("r04b-controller","r04c-controller").replace("sea-r04b","sea-r04c").replace("R04B macro crossing study","R04C responsive crossing study").replace("r04b-surface-study-1","r04c-responsive-study-1")
html=patch(html,'<script src="sea-r04c.js?v=1"></script>','<script src="r04c-film-gates.js?v=1"></script>\n<script src="sea-r04c.js?v=1"></script>')
(root/"r04c.html").write_text(html)
(root/"r04c-controller.js").write_text((artifact/"r04b-controller.js").read_text().replace("R04B","R04C"))
(root/"r04b-macro.webp").write_bytes((artifact/"r04b-macro.webp").read_bytes())
# Default empty only during the live capture phase; populated before tests.
(root/"r04c-film-gates.js").write_text("window.ARANCIA_R04C_FILM_GATES={}\n")
print("R04C same-shader responsive fallback prepared.")

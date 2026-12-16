// ARANCIA | The drop. Native page scrolling selects a destination. The
// camera, the pendant bead and the film players each keep their own time.
;(()=>{
'use strict'
const screen=$('.screen'), cellar=$('.cellar'), table=$('.table'), type=$('.ritual')
const again=$('.second-controls'), follow=$('#follow'), bead=$('#bead')
const poolMovie=$('#returnFilm'), pourMovie=$('#serveFilm'), backup=$('#poolBackup')
let dropMovie=poolMovie
// Both responsive crops sample one full-height, overscanned master.
const SERVE_SAMPLE=258, SERVE_END=SERVE_SAMPLE/30, LAST_SHEET=SERVE_SAMPLE>>4
const finalStill=$('.served'), coast=$('#coast'), voyage=makeSea(coast,reduced)
let serveFailed=false
const inFlight=()=>phase==='rise'||phase==='pour'
const SHEET_FPS=30
const wash=$('.wash')
const portrait=matchMedia('(max-aspect-ratio:1/1)')
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)}
const lerp=(a,b,x)=>a+(b-a)*x
const bell=x=>Math.exp(-x*x)
const move=(x,y)=>'translate3d('+x+'px,'+y+'px,0)'
const opacity=(el,a)=>el.style.opacity=clamp(a)
const tau=Math.PI*2
let phase='top',bottom=false,frameId=0,then=0,clock=0,cycle=0,period=4.3,followStart
let rect,goal,width,height,tracking=false,focusNext=false
// Project a location on the cylindrical label into the rendered film gate.
function project(x,y,cold=false){
  const [c,s,dy]=cold?[1,0,-.056]:[.99339,.11475,.02]
  return [.5+(x*c-y*s)/1.36,.5+(x*s+y*c+dy)/1.36]
}
function texture(source){
  const c=document.createElement('canvas')
  c.width=c.height=960
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(source,0,0,960,960)
  return ctx.getImageData(0,0,960,960).data
}
// Trace a spherical cap into the printed artwork. Pin-light on the upper
// left, a reflected softbox, dark contact line and focused light at the foot.
function lens(pixels,width,cx,cy,radius,tall,tex,u,v,macro=0){
  const size=pixels.length/(width*4)
  for(let j=Math.max(0,Math.floor(cy-radius*tall));j<=Math.min(size-1,cy+radius*tall);j++){
    for(let i=Math.max(0,Math.floor(cx-radius));i<=Math.min(width-1,cx+radius);i++){
      const x=(i+.5-cx)/radius,y=(j+.5-cy)/(radius*tall),d=x*x+y*y
      if(d>=1)continue
      const z=Math.sqrt(1-d),k=(j*width+i)*4
      const mx=x*(1.3*z+.24),my=y*(1.3*z+.24)
      const scale=macro?.335:radius/width*1.56
      const sx=Math.floor(959*clamp(u-scale*mx)),sy=Math.floor(959*clamp(v-scale*my))
      const off=4*(sx+960*sy)
      const glint=bell((x+.31)*7)*bell((y+.53)*11)+.87*bell((x+.53)*21)*bell((y+.39)*17)
      const strip=bell((x+.71-.35*y*y)*17)*ease(.62,.21,Math.abs(y+.24))
      const rim=bell((z-.34)*14)*(.52+.42*x-.14*y)+.84*bell((z-.22)*16)*Math.max(0,-y)
      const foot=bell((y-.66+.64*x*x)*10)*ease(.87,.35,Math.abs(x-.12))
      const light=clamp(.91*strip+1.55*glint+rim+.84*foot+.12*bell((my+.69)*9))
      const shade=clamp(.79+.16*y-.35*bell((z-.46)*7)-.39*bell((z-.18)*15))
      const alpha=clamp((1-d)*radius*.7)*(.86+light*.14)
      for(let channel=0;channel<3;channel++){
        const base=tex?tex[off+channel]:[211,145,75][channel]
        const sky=[255,230,193][channel]*(.88+.10*y)
        let tone=lerp(base,sky,.12+.39*macro)
        if(macro) tone=lerp(tone,[103,19,8][channel],.66*ease(.18,.59,-my)*ease(.91,.78,-my))
        pixels[k+channel]=lerp(tone*shade,255,light)
      }
      pixels[k+3]=255*alpha
    }
  }
}
function wetLabel(img,target,cold){
  let data
  try{data=texture(img)}catch{}
  const n=target.width,ctx=target.getContext('2d'),layer=ctx.createImageData(n,n)
  let seed=6936
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const sites=[]
  for(let i=0;i<354;i++){
    const a=2*rand()-1, y=-.451+.918*rand(),x=.17*a
    const [u,v]=project(x,y,cold),r=(.0019+.005*rand()**4+(.004*rand())*(i%12===0))*(1-.38*a*a)
    if(sites.some(([p,q,k])=>(p-u)**2+(q-v)**2<(r+k)**2*1.4))continue
    sites.push([u,v,r])
    lens(layer.data,n,u*n,v*n,n*r,1+.48*rand()**2,data,u,v)
  }
  ctx.putImageData(layer,0,0)
  if(!cold)buildBead(data)
}
// The same lens moves from the label to the seam, through free fall
// and into the close-up. Its position is always in viewport coordinates.
function buildBead(data){
  const w=bead.width,ctx=bead.getContext('2d'),layer=ctx.createImageData(w,w)
  lens(layer.data,w,w/2,w/2,w*.48,1,data,.495,.55,1)
  ctx.putImageData(layer,0,0)
}
buildBead(null)
for(const [img,canvas,cold] of [[$('.can'),$('#dew'),false],[$('.cold'),$('#coldDew'),true]]){
  const ready=()=>wetLabel(img,canvas,cold)
  if(img.complete&&img.naturalWidth)ready()
  else img.addEventListener('load',ready,{once:true})
}
function sphere(el,x,y,r,stretch){
  const w=r*2.08,h=w*stretch
  el.style.transform=move(x-w*.5,y-h*.5)+' scale('+w/el.width+','+h/el.height+')'
}
function measure(){
  width=screen.clientWidth;height=screen.clientHeight
  rect=stage.getBoundingClientRect()
  table.style.transform=''
  const box=table.getBoundingClientRect()
  goal={x:box.left+box.width*.5,y:box.top+box.width*.83456,size:box.width}
}
function resize(){
  if(phase==='voyage'||phase==='sea'){
    measure();positionPool(4.25);voyage.resize(glassGate());return
  }
  if(phase==='pour'){measure();framePour(shotTime)}
  else if(phase==='top'||phase==='rest'||phase==='glass')measure()
  else {
    // Restore the untransformed gate briefly, within one paint.
    const old=stage.style.translate
    stage.style.translate='none'
    measure()
    stage.style.translate=old
    positionPool(phase==='rise'?shotTime:0)
  }
}
function stopDrips(){
  bead.hidden=true
}
function nextFrame(){
  if(!frameId&&!document.hidden)frameId=requestAnimationFrame(tickCamera)
}
function resetClock(){
  then=0
  clock=0
  nextFrame()
}
// The droplet creeps, collects smaller beads and stretches under the seam.
// Its detached part accelerates all the way past the viewport bottom.
const lanes=[.059,-.070,.116,-.021,.086]
function trail(t){
  const lane=lanes[cycle%lanes.length],p=clamp(t/1.72)
  const slip=.6*p+.4*ease(.31,1,p)+.016*Math.sin(4*Math.PI*p)
  let y=lerp(-.035+.105*(cycle%3),.504,slip)
  const x=lane+.051*(1-p)+.004*Math.sin(19*p)*(1-p)
  const r=(.006+.007*p+.004*ease(1.69,2.08,t))*ease(0,.42,t)
  const [u,v]=project(x,y)
  const fall=clamp((t-2.08)/.89)
  return {u,v:v+.011*ease(1.7,2.1,t),r,stretch:1.19+.29*Math.sin(9*p)**2+.43*ease(1.79,2.1,t),fall}
}
function airborne(a){
  const f=a.fall,y=rect.top+a.v*rect.width
  return {u:a.u+.006*f,v:(lerp(y,height+44,f*f)-rect.top)/rect.width,
    r:a.r,stretch:1.12+(a.stretch-1.23)*Math.exp(-8*f)+.11*Math.cos(f*17),fall:f}
}
function drip(){
  if(clock>=period){cycle++;clock=0;period=4.3+1.4*Math.abs(Math.sin(cycle*82.6))}
  const a=trail(clock)
  bead.hidden=a.fall===1
  if(!bead.hidden){
    const b=a.fall?airborne(a):a
    sphere(bead,rect.left+b.u*rect.width,rect.top+b.v*rect.width,b.r*rect.width,b.stretch)
  }
}

// Independent decoder and sheet fallback for the two tabletop shots. No seeking on
// scroll. Never await a canplay event before requesting inline playback.
const poolSheets=new Map()
let sheetMode=manualFrames,shotTime=0,token=0,stall=0,painted=-1,loading=0
function getSheet(n){
  if(!poolSheets.has(n)){
    const img=new Image(),record={img}
    poolSheets.set(n,record)
    img.onload=()=>record.ready=true
    img.onerror=()=>record.bad=true
    img.src=(dropMovie===pourMovie?'s04/frames-':'../../../templates/arancia/frames/pool-')+n+'.webp'
  }
  return poolSheets.get(n)
}
function warm(){
  if(reduced.matches)return
  if(useFrames||sheetMode){sheetMode=true;getSheet(0);getSheet(1);return}
  preload(dropMovie)
}
function preload(movie){
  if(movie.getAttribute('src'))return
  movie.preload='auto'
  movie.muted=movie.defaultMuted=movie.playsInline=true
  movie.src=movie===pourMovie?'s04/serve.mp4':'../../../templates/arancia/pool.mp4?v=360'
  movie.load()
}
function cue(movie){
  halt()
  dropMovie=movie
  shotTime=stall=loading=0
  serveFailed=false
  painted=-1
  sheetMode=manualFrames||useFrames||!!movie.error
  const size=movie===pourMovie?560:512
  if(backup.height!==size){
    backup.height=size
    backup.width=movie===pourMovie?1008:512
  }
  if(dropMovie.readyState>0)dropMovie.currentTime=0
  warm()
}
function halt(){
  table.removeAttribute("data-wing")
  delete table.dataset.hold
  token++
  dropMovie.pause()
  poolSheets.clear()
}
function fallback(id){
  if(id!==token||!inFlight()||sheetMode||document.hidden)return
  dropMovie.pause()
  sheetMode=true
  getSheet(Math.min(dropMovie===pourMovie?LAST_SHEET:7,Math.floor(shotTime*SHEET_FPS/16)))
}
function playShot(){
  const id=++token
  stall=loading=0
  if(sheetMode)return
  try{dropMovie.play()?.catch(()=>fallback(id))}catch{fallback(id)}
}
for(const movie of [poolMovie,pourMovie])movie.addEventListener('error',()=>{
  if(movie!==dropMovie)return
  if(inFlight())fallback(token)
  else sheetMode=true
})
function readShot(dt){
  const serving=dropMovie===pourMovie, end=serving?SERVE_END:4.25
  if(!sheetMode){
    const now=dropMovie.currentTime
    stall=now>shotTime?0:stall+dt
    shotTime=Math.max(shotTime,now)
    if(now>.001&&dropMovie.readyState>=2)table.dataset.view=serving?'pouring':'video'
    if(serving&&now>=end){
      dropMovie.pause()
      shotTime=SERVE_END
      return true
    }
    if(dropMovie.ended){if(serving&&now<end-.04)serveFailed=true;return true}
    if(stall>.82)fallback(token)
  }
  if(sheetMode){
    const next=serving?Math.min(SERVE_END,shotTime+dt):shotTime+dt
    if(!serving&&next>=end)return true
    const f=serving?Math.min(SERVE_SAMPLE,Math.floor(next*30+1e-7)):Math.floor(next*SHEET_FPS),n=f>>4
    const tile=getSheet(n),lastSheet=serving?LAST_SHEET:7
    if(n<lastSheet)getSheet(n+1)
    if(n<lastSheet-1)getSheet(n+2)
    for(const key of poolSheets.keys())if(key<n)poolSheets.delete(key)
    if(!tile.ready){
      loading+=dt
      if(tile.bad||loading>4){if(serving)serveFailed=true;return true}
      return false
    }
    loading=0
    shotTime=next
    if(f!==painted){
      const w=backup.width,h=backup.height
      backup.getContext('2d').drawImage(tile.img,(f%4)*w,((f%16)>>2)*h,w,h,0,0,w,h)
      painted=f
      table.dataset.view='frames'
    }
    return serving&&f===SERVE_SAMPLE
  }
  return !serving&&shotTime>=end-.01
}
// Optical axis is the impact point, 83.456% down the square plate.
// Keep it under the bead at impact, then pull back to reveal the print.
function positionPool(time){
  const up=ease(.65,3.1,time)
  const x=lerp(width*.5,goal.x,up),y=lerp(height*.667,goal.y,up)
  const zoom=lerp(portrait.matches?1.09:1.26,1,up)
  table.style.transform=(portrait.matches?'':'translate(-50%,-50%) ')+move(x-goal.x,y-goal.y)+' scale('+zoom+')'
  type.style.transform=move(0,28*(1-ease(2.03,3.42,time)))
  opacity(type,ease(2.03,3.42,time))
  opacity(again,ease(3.42,4.17,time))
}
// The original tabletop is also the viewport for the entire serving shot.
// Transform around the existing 83.46% foot anchor, avoiding layout reads in RAF.
function framePour(time){
  table.toggleAttribute("data-wing",time>1.42&&time<3.15)
  const push=ease(.10,.96,time)*(1-ease(7.34,8.57,time))
  const clear=ease(.04,.44,time)
  // Overscan the ends of the stream so it always enters from the
  // viewport edge. Preserve the tab and the base on narrow handsets.
  const follow=ease(1.62,2.12,time)
  const full=Math.max(height*1.15,width*.42)
  const size=lerp(goal.size,lerp(Math.min(full,width*1.70),full,follow),push)
  const x=lerp(goal.x,width*.5,push)
  const y=lerp(goal.y-goal.size*.3346,height*.5,push)+size*.3346
  table.style.transform=(portrait.matches?'':'translate(-50%,-50%) ')+move(x-goal.x,y-goal.y)+' scale('+size/goal.size+')'
  opacity(type,1-clear)
  opacity(again,1-clear)
  opacity($('header'),1-ease(.12,.60,time)*(1-ease(7.9,8.6,time)))
}
function setDark(dark){
  screen.classList.toggle('dark',dark)
  $('meta[name="theme-color"]').content=dark?'#610e13':'#fff2d9'
}
function studio(){cellar.classList.remove('studio')}
const travel=$('#travel'), replayRitual=$('#again'), notice=$('#liftNotice')||document.createElement('span')
function ritualCopy(){
  const it=lang==='it', filled=['glass','voyage','sea'].includes(phase), pouring=phase==='pour'
  const lines=copy[lang].ritual
  $('.ritual small').textContent=filled?(it?'Arancia rossa':'Blood orange'):lines[0]
  $('#ritual span').textContent=filled?(it?'Un sorso':'A sip of'):lines[1]
  $('#ritual i').textContent=filled?(it?'di Sicilia.':'Sicily.'):lines[2]
  $('.ritual p').textContent=filled?(it?'Segui le bollicine fino alle acque di Cefalù.':'Follow the bubbles to the waters of Cefalù.'):lines[3]
  again.inert=pouring
  if(!pouring&&phase!=='voyage')$('header').style.opacity=''
  if(phase!=='voyage')$('header').inert=pouring
  travel.disabled=pouring
  travel.textContent=filled?(it?'Portami al mare':'Take me to the coast'):pouring?(it?'La mescita…':'Serving…'):(it?'Versa sul ghiaccio':'Pour over ice')
  replayRitual.disabled=pouring
  replayRitual.textContent=filled?(it?'Rivedi la mescita':'Replay the pour'):copy[lang].again
  table.setAttribute('aria-label',filled?(it?'Un bicchiere di aranciata rossa frizzante con ghiaccio.':'A filled glass of sparkling blood orange over ice.'):pouring?(it?'La lattina si solleva e versa l’aranciata sul ghiaccio.':'The can lifts and pours blood orange over ice.'): (it?'Lattina ghiacciata appoggiata sul tavolo.':'Chilled can resting on the table.'))
  cellar.dataset.phase=phase
}
window.onRitualLanguage=()=>{
  ritualCopy()
  if(bottom)resize()
}
function finish(){
  hideCoast()
  halt()
  stopDrips()
  phase='rest'
  wash.hidden=true
  main.style.visibility='hidden'
  cellar.style.visibility='visible'
  setDark(true)
  studio()
  opacity(table,1)
  table.dataset.view='still'
  positionPool(4.25)
  cellar.inert=false
  cellar.setAttribute('aria-hidden','false')
  cue(pourMovie)
  ritualCopy()
  if(focusNext)$('#ritual').focus({preventScroll:true})
  focusNext=false
}
function beginLift(focus=false){
  if(phase!=='rest')return
  notice.textContent=''
  measure()
  positionPool(4.25)
  phase='pour'
  // Warm the high-resolution rest image while the camera is moving.
  finalStill.decode().catch(()=>{})
  focusNext=focus
  cue(pourMovie)
  ritualCopy()
  voyage.warm()
  if(focus||cellar.contains(document.activeElement))$('#ritual').focus({preventScroll:true})
  if(reduced.matches){
    finishLift();return
  }
  playShot()
  resetClock()
}
finalStill.addEventListener('error',()=>{
  if(phase==='glass'){
    serveFailed=true
    finishLift()
  }
})
function finishLift(){
  if(serveFailed||finalStill.complete&&!finalStill.naturalWidth){
    at=1
    finish()
    align()
    notice.textContent=lang==='it'?'Animazione non disponibile. Riprova.':'Animation unavailable. Try again.'
    return
  }
  halt()
  phase='glass'
  // A wheel tail, a held key, or a finger already down belongs to the
  // previous movement. Re-arm only after input quiets or a new touch begins.
  locked=true
  align()
  park()
  positionPool(4.25)
  voyage.warm()
  // The end plate was exported from the last exact source frame. Retain
  // the decoded video/sheet if the still is not yet ready, then swap once.
  const id=token
  function showStill(){
    if(phase!=='glass'||id!==token||!finalStill.naturalWidth)return
    const last=table.dataset.view
    if(last==='pouring'||last==='frames')table.dataset.hold=last
    table.dataset.view='served'
    // Avoid an empty compositor frame when the hardware decoder detaches.
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if(id===token)delete table.dataset.hold
    }))
  }
  if(reduced.matches&&finalStill.complete)showStill()
  else finalStill.decode().then(showStill,showStill)
  ritualCopy()
  if(!reduced.matches){
    for(const el of [type,again])el.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:480,easing:'ease-out'})
  }
  if(focusNext)$('#ritual').focus({preventScroll:true})
  focusNext=false
}
// The new highball foot is not at the square centre: use the actual
// displayed plate, including responsive crop, rather than a guessed viewport point.
function glassGate(){
  const b=table.getBoundingClientRect(),r=screen.getBoundingClientRect()
  return {x:b.left-r.left+b.width*0.500000000,y:b.top-r.top+b.width*0.907949585,size:b.width}
}
function hideCoast(){
  voyage.stop()
  coast.hidden=true
  coast.inert=true
  coast.setAttribute('aria-hidden','true')
}
function restoreGlass(focus=false){
  hideCoast()
  halt()
  phase='glass'
  cellar.style.visibility='visible'
  cellar.inert=false
  cellar.setAttribute('aria-hidden','false')
  table.dataset.view='served'
  positionPool(4.25)
  setDark(true)
  ritualCopy()
  if(focus)$('#ritual').focus({preventScroll:true})
}
function beginCoast(focus=false){
  if(phase!=='glass'||!finalStill.naturalWidth)return
  halt()
  phase='voyage'
  focusNext=focus
  cellar.dataset.phase=phase
  cellar.inert=true
  cellar.setAttribute('aria-hidden','true')
  coast.hidden=false
  coast.inert=true
  coast.setAttribute('aria-hidden','true')
  voyage.begin(glassGate())
  if(reduced.matches){finishCoast();return}
  resetClock()
}
function finishCoast(){
  phase='sea'
  cellar.dataset.phase=phase
  voyage.complete()
  cellar.style.visibility='hidden'
  coast.inert=false
  coast.setAttribute('aria-hidden','false')
  if(focusNext)$('#salute').focus({preventScroll:true})
  focusNext=false
}
function descend(){
  const pause=followStart.fall?0:.54
  const p=clamp((clock-pause)/1.54),g=pause?ease(0,pause,clock):0
  const leave=ease(.04,.64,p),pan=ease(.04,.79,p)
  const fate=followStart
  const x=rect.left+rect.width*lerp(fate.u,fate.footX,g)
  const y=rect.top+rect.height*lerp(fate.v,fate.footY,g)
  const radius=rect.width*lerp(fate.r,.021,g)
  // Camera catches up with the bead, holds it in macro, then lets it
  // accelerate into the table. The background moves through the focal plane.
  const mid=height*.447,hit=height*.667
  const yScreen=lerp(y+height*.095*ease(0,.31,p),mid,pan)+(hit-mid)*Math.pow(clamp((p-.68)/.32),2)
  const zoom=ease(.06,.49,p)*(1-ease(.68,1,p))
  const r=lerp(lerp(radius,goal.size*(portrait.matches?.042:.048),ease(.65,.99,p)),Math.min(width*.095,height*.076,76),zoom)
  const shape=lerp(fate.stretch,1.16+.61*ease(.32,.54,clock)*Math.exp(-12*p)
      +.09*Math.sin(p*tau*3)+.18*ease(.77,.99,p),ease(0,.26,clock))
  bead.hidden=false
  sphere(bead,lerp(x,width*.5,pan),yScreen,r,shape)
  stage.style.translate='0 '+(-height*.92*leave)+'px'
  // Warm light passes upwards across the screen during the camera move.
  wash.style.transform=move(0,-height*1.4*ease(.05,.74,p))
  main.style.opacity=1-ease(.04,.46,p)
  $('article').style.opacity=1-ease(0,.25,p)
  $('.controls').style.opacity=1-ease(0,.19,p)
  opacity(table,ease(.46,.88,p))
  if(p>.39&&!screen.classList.contains('dark'))setDark(true)
  if(p>=1){
    phase='rise'
    if(!sheetMode)preload(pourMovie)
    wash.hidden=true
    main.style.visibility='hidden'
    playShot()
  }
}
function tickCamera(now){
  frameId=0
  const dt=then?Math.min(.25,Math.max(0,(now-then)/1000)):0
  then=now
  clock+=dt
  if(phase==='top'){
    if(reduced.matches||zoom||scene!=='can')return
    drip()
  }else if(phase==='dive')descend()
  else if(phase==='rise'){
    if(readShot(dt)){finish();return}
    positionPool(shotTime)
    if(shotTime>0)bead.hidden=true
  }else if(phase==='pour'){
    if(readShot(dt)){finishLift();return}
    framePour(shotTime)
  }else if(phase==='voyage'){
    if(voyage.frame(clock)){finishCoast();return}
  }else return
  nextFrame()
}
function goDown(focus=false){
  if(bottom)return
  const live=scene==='can'&&!zoom&&!reduced.matches&&clock>.22&&clock<2.83
  let a=live?trail(clock):{u:.527,v:.775,r:.006,stretch:1.19}
  if(a.fall)a=airborne(a)
  bottom=true
  phase='dive'
  cellar.dataset.phase=phase
  cellar.inert=true
  cellar.setAttribute('aria-hidden','true')
  studio()
  focusNext=focus
  if(scene!=='can'||zoom)settle()
  stopDrips()
  main.inert=true
  main.setAttribute('aria-hidden','true')
  measure()
  const [footX,footY]=project(Math.min(.127,(a.u-.5)*1.29+.042),.503)
  followStart={...a,footX,footY:footY+.015}
  table.dataset.view=''
  opacity(table,0)
  cellar.style.visibility='visible'
  if(reduced.matches){finish();return}
  wash.hidden=false
  wash.style.transform='none'
  cue(poolMovie)
  positionPool(0)
  resetClock()
}
function goUp(focus=false,replay=false){
  if(!bottom)return
  hideCoast()
  bottom=false
  phase='top'
  cellar.dataset.phase=phase
  halt()
  dropMovie=poolMovie
  wash.hidden=true
  setDark(false)
  stopDrips()
  main.inert=false
  main.setAttribute('aria-hidden','false')
  cellar.inert=true
  cellar.setAttribute('aria-hidden','true')
  main.style.visibility='visible'
  main.style.opacity=''
  stage.style.translate=''
  $('article').style.opacity=''
  $('.controls').style.opacity=''
  measure()
  if(!reduced.matches)main.animate([{opacity:0},{opacity:1}],{duration:replay?270:480,easing:'ease-out'})
  resetClock()
  if(focus)follow.focus({preventScroll:true})
}
// A native scroll step starts one shot. Inertial events never advance a
// second chapter during the same gesture, and a reverse swipe can cancel.
const credit=$('#credit')
let at=0,anchor=0,parking=0,inTouch=false,locked=false,range=0
function extent(){return Math.max(0,document.documentElement.scrollHeight-innerHeight)}
function offset(){return Math.round(at*extent()/(stops.length-1))}
function align(){
  range=extent()
  anchor=offset()
  if(Math.abs(scrollY-anchor)>1)scrollTo({top:anchor,behavior:'instant'})
}
// Four deliberate resting destinations, one movement per fresh gesture.
const stops=[0,1,2,3]
function visit(dest,focus=false){
  if(dest===at||!stops.includes(dest)||Math.abs(dest-at)!==1)return false
  if(dest>at&&at===1&&phase!=='rest')return false
  if(dest>at&&at===2&&(phase!=='glass'||!finalStill.naturalWidth))return false
  const old=at
  at=dest
  notice.textContent=''
  if(dest===0)goUp(focus)
  else if(dest===1&&old===0)goDown(focus)
  else if(dest===1){focusNext=focus;finish()}
  else if(dest===2&&old===1)beginLift(focus)
  else if(dest===2)restoreGlass(focus)
  else if(dest===3)beginCoast(focus)
  return true
}
function jump(dest,focus=true){
  if(visit(dest,focus))locked=true
  align()
  park()
}
$('.skip-link').onclick=event=>{
  event.preventDefault()
  ;(at===3&&phase==='sea'?$('#salute'):at?$('#ritual'):main).focus({preventScroll:true})
}
follow.onclick=()=>jump(1)
$('#back').onclick=()=>{
  if(at===2){at=1;finish()}
  jump(0)
}
replayRitual.onclick=()=>{
  if(phase==='glass'){
    at=1
    finish()
    jump(2)
  }else if(phase==='rest'){
    goUp(false,true)
    goDown(true)
  }
}
travel.onclick=()=>jump(phase==='glass'?3:2)
$('#return').onclick=()=>jump(2)
$('#wave').onclick=()=>{restoreGlass();beginCoast(true);align();park()}
$('#restart').onclick=()=>{at=0;goUp(true);align();park()}
$('#photo').onclick=()=>credit.showModal()
function park(){
  clearTimeout(parking)
  if(inTouch)return
  parking=setTimeout(()=>{
    if(inTouch)return
    locked=false
    align()
  },165)
}
function scroll(){
  const span=extent()
  if(!span||credit.open)return
  const pos=clamp(scrollY/span)*span
  if(range!==span){locked=true;align();park();return}
  if(!locked){
    const distance=pos-anchor,down=distance>0
    if(Math.abs(distance)>=Math.min(down?22:34,span*.024)){
      const next=at+(down?1:-1)
      if(visit(next))anchor=pos
      locked=true
    }
  }
  park()
}
window.addEventListener('scroll',scroll,{passive:true})
window.addEventListener('wheel',event=>{
  if(phase==='pour'&&event.deltaY>0)locked=true
  if(locked)park()
},{passive:true})
window.addEventListener('touchstart',()=>{
  inTouch=true
  locked=false
  anchor=scrollY
  clearTimeout(parking)
},{passive:true})
function release(){inTouch=false;park()}
window.addEventListener('touchend',release,{passive:true})
window.addEventListener('touchcancel',release,{passive:true})
window.addEventListener('resize',()=>{locked=true;resize();align();park()},{passive:true})
window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||credit.open)return
  const navigation=['ArrowDown','PageDown',' ','ArrowUp','PageUp','Escape']
  if(event.repeat&&navigation.includes(event.key)){event.preventDefault();return}
  if(at&&event.key==='Escape'){event.preventDefault();jump(at-1);return}
  if(event.target.closest?.('input,select,textarea')||(event.key===' '&&event.target.closest?.('button,a')))return
  if(['ArrowDown','PageDown',' ','ArrowUp','PageUp'].includes(event.key)){
    event.preventDefault()
    if(!locked)jump(at+(['ArrowUp','PageUp'].includes(event.key)||event.key===' '&&event.shiftKey?-1:1))
  }
})
document.addEventListener('visibilitychange',()=>{
  then=0
  if(document.hidden){
    cancelAnimationFrame(frameId)
    frameId=0
    if(inFlight())dropMovie.pause()
  }else{
    if(inFlight())playShot()
    nextFrame()
  }
})
window.onHeroState=(done,close)=>{
  if(phase!=='top')return
  if(!done||close||reduced.matches){stopDrips();tracking=false;return}
  if(tracking){measure();return}
  tracking=true
  measure()
  warm()
  resetClock()
}
reduced.addEventListener('change',()=>{
  if(reduced.matches){
    if(at===2&&phase==='pour'){
      finishLift()
    }else if(at===3&&phase==='voyage')finishCoast()
    else if(at===1&&phase!=='rest')finish()
  }
  window.onHeroState(scene==='can',zoom)
})
range=extent()
cellar.style.visibility='hidden'
// Direct diagnostic entry is stationary, never auto-starts a lift.
if(pourEntry){
  at=1
  bottom=true
  main.inert=true
  main.setAttribute('aria-hidden','true')
  measure()
  finish()
  align()
  park()
}else{
  window.onHeroState(scene==='can',zoom)
  if(scrollY>innerHeight*.45){
    at=1;bottom=true;main.inert=true;main.setAttribute('aria-hidden','true')
    if(scene!=='can')settle()
    measure();finish();align();park()
  }
}
})()

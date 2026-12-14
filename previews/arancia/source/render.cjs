const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
const W=Number(process.argv[2]||1024),out=createCanvas(W,W),c=out.getContext('2d'),pi=Math.PI
const {sin,cos,abs,pow,min,max}=Math
const clip=x=>min(1,max(0,x)),smooth=x=>clip(x)**2*(3-2*clip(x))
let seed=53,R=()=>((seed=seed*16807%2147483647)/2147483647)
let drops=Array.from({length:185},(_,i)=>({life:.55+1.2*R(),sign:R()<.5?-1:1,r:.002+.011*R()**2,vel:R()*.46+.15,vy:R()*.64-.58,t:i<116?.58+.92*R():2.04+2.33*R(),phase:R()*6.28}))
const pts=fs.readFileSync('hero.css','utf8').split('polygon(')[1].split(')')[0].split(',').map(a=>a.split(' ').map(parseFloat))
let fruit,atlas,can
const draw=t=>{
 const e=(a,b)=>smooth((t-a)/(b-a))
 c.setTransform(W/1.36,0,0,W/1.36,W/2,W/2)
 c.fillStyle='#fff2d9';c.fillRect(-1,-1,2,2)
 const rise=e(.17,1.63),open=e(.27,1.82),retreat=e(1.32,2.53),build=e(1.22,2.64),drain=e(2.29,4.65)
 const edge=-.565+1.13*drain
 const drift=-.032*(1-e(0,1.62)),dy=-.02*sin(pi*e(0,1.31))
 function piece(sign){
  const top=sign<0
  const tip=.52*rise+.54*retreat,room=1-.23*open-.62*retreat
  c.save()
  c.translate(sign*(.038*rise-.057*retreat),dy+sign*(.21*open+.055*retreat))
  c.rotate(drift+sign*(.115*rise+.39*retreat))
  c.scale(room,room)
  const cut=691
  c.save()
  c.scale(1,cos(tip))
  if(top)c.drawImage(fruit,0,0,1254,cut,-.44,-cut/1254,1,cut/1254+.00035)
  else c.drawImage(fruit,0,cut,1254,1254-cut,-.44,0,1,1-cut/1254+.00035)
  c.restore()
  if(tip>.0001){
   c.scale(1,sin(tip))
   c.rotate(sign*(.18*rise+.18*retreat))
   c.drawImage(atlas,336,30,563,565,-.44,-.44,.88,.88)
  }
  c.restore()
 }
 function spray(late){
  for(const p of drops){
   const dt=t-p.t
   if(dt<=0||dt>=p.life||p.t>2!==late)continue
   let age=dt/p.life
   const x=p.sign*((late?.14:.065)+p.vel*dt*(late?.54:1))
   const y=late?-.565+1.13*smooth((p.t-2.29)/2.36):0
   const z=y+dt*(p.vy+.47*dt)+.047*sin(p.phase)
   const r=p.r*(1-smooth(age))*(late?.68:1)
   c.save();c.translate(x,z);c.rotate(Math.atan2(p.vy+.94*dt,p.sign*p.vel))
   c.globalAlpha=smooth(dt/.17)*(1-smooth((abs(x)-.51)/.14))*(1-smooth((abs(z)-.53)/.13))*(1-e(4.46,5.07))
   c.drawImage(atlas,1061,731,42,46,-1.35*r,-r,2.7*r,2*r);c.restore()
  }
 }
 function shell(){
  c.beginPath()
  pts.forEach(([x,y])=>c.lineTo((x-50)*.0085,(y-47.3)*.01275))
  c.closePath();c.clip()
 }
 // The two fronts expand out of the cut to cover the entire silhouette.
 function fill(){
  if(t<1.21)return
  c.save()
  shell()
  const h=.09+.53*build
  c.beginPath()
  for(let i=0;i<=96;i++){
   let x=i/160-.3
   let wave=(.016*sin(19*x+5*t)+.021*cos(11*x-4*t))*(1-e(2.17,2.63))
   c.lineTo(x,-h+wave)
  }
  c.lineTo(.4,h);c.lineTo(-.4,h);c.closePath();c.clip()
  c.drawImage(can,-.425,-.473*1.275,.85,1.275)
  if(drain<1){
   c.beginPath()
   for(let i=0;i<=130;i++){
    let x=i/200-.325
    c.lineTo(x,edge+.032*sin(14*x+3*t)+.025*sin(34*x-5*t)+.13*x)
   }
   c.lineTo(.4,.65);c.lineTo(-.4,.65);c.closePath();c.clip()
   c.fillStyle='#be2301';c.fillRect(-.4,-.6,.8,1.2)
   for(let i=0;i<7;i++){
    let v=(i*.22+.18*t)%1.54-.77
    c.save();c.translate(.02*sin(i+t),v);c.rotate(.16*sin(2*t+i));c.scale(i%2?1:-1,1)
    c.drawImage(atlas,0,684,1254,540,-.52,-.23,1.04,.46);c.restore()
   }
   const g=c.createLinearGradient(-.22,0,.22,.06)
   g.addColorStop(0,'#53000070');g.addColorStop(.19,'#ffce7040');g.addColorStop(.55,'#ff551100');g.addColorStop(1,'#62000599')
   c.fillStyle=g;c.fillRect(-.42,-.62,.84,1.24)
  }
  c.restore()
 }
 // Curved sheet of juice. Project continuous texture coordinates along the arc.
 function sheet(side){
  const front=side<0
  let n=e(.41,1.45),a=e(1.26,2.71)
  if(n===0)return
  const fade=front?e(4.29,4.96):e(2.03,2.75)
  if(fade===1)return
  const width=(.32+.91*n-.56*a)*(1-.24*fade)
  const height=.025+.34*n-.053*a
  const y=front?-.506*a+1.01*drain+.076*fade:.49*a
  c.save()
  c.globalAlpha=e(.41,.74)*(1-fade)
  c.translate(-.133*y,y+dy)
  c.rotate(side*(.08+.12*n-.23*a)+a*.12*sin(t*3))
  const slices=Math.ceil(width*W/1.36)
  for(let j=0;j<slices;j++){
   const u=j/slices,k=u*2-1
   const warp=.064*sin(5*k-3.6*t)+.036*sin(9*k+2.9*t)
   const v=u+warp*(1-k*k)*.6
   const b=(1-k*k)*(.045*sin(5*k+3*t)+.028*cos(k*8-3*t))*n
   const h=height*(1+.18*sin(k*6+t*4))
   c.drawImage(atlas,4+1240*(front?v:1-v),684,3,540,(u-.5)*width,b-h*.5,width/slices+.00062,h)
  }
  c.restore()
 }
 spray(false)
 if(t<2.65){piece(1);piece(-1)}
 fill()
 sheet(1);sheet(-1)
 spray(true)
}
;(async()=>{
 ;[fruit,atlas,can]=await Promise.all(['fruit','splash','rossa'].map(x=>loadImage(x+'.webp')))
 if(process.argv[3]==='test'){
 for(let i=0;i<24;i++){draw(i*.22);fs.writeFileSync('/tmp/f'+String(i).padStart(2,'0')+'.jpg',out.toBuffer('image/jpeg',90))}
 }else{
 for(let i=0;i<324;i++){draw(i/60);if(!process.stdout.write(out.data()))await new Promise(r=>process.stdout.once('drain',r))}
 }
})()

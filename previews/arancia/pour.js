// Motion in fruit-width units. The camera stays level as the two cut planes tip forward.
function shoot(ctx,fruit,atlas,t,target,pose,drops){
 const ease=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
 const split=ease(.15,1.18), fly=ease(.94,2.06), pour=ease(1.47,3.25)
 const x=target.x,y=target.y+target.h*(pour-.5), w=target.w
 const lift=Math.sin(Math.PI*ease(0,.52))
 function piece(side){
  const top=side<0, depth=Math.sin(split*.58+fly*.65)
  ctx.save()
  const room=target.phone?1-.22*split:1
  ctx.translate(.44,.55)
  ctx.scale(room,room)
  ctx.translate(-.44,-.55)
  ctx.translate(.44+pose.x+side*(.044*split+.29*fly),.552+pose.y+side*(.211*split+.45*fly)-lift*.027)
  ctx.rotate(pose.angle+side*(.155*split+.72*fly))
  ctx.scale(1+.03*lift-.16*fly,1-.32*depth)
  ctx.globalAlpha=1-ease(1.16,target.phone?1.49:1.65)
  const cut=691
  if(top)ctx.drawImage(fruit,0,0,1254,cut,-.44,-cut/1254,1,cut/1254+.0007)
  else ctx.drawImage(fruit,0,cut,1254,1254-cut,-.44,0,1,1-cut/1254)
  if(depth>0){
   ctx.scale(1,depth/(1-.32*depth))
   ctx.rotate(side*split*.25)
   ctx.drawImage(atlas,336,30,563,565,-.442,-.442,.884,.884)
  }
  ctx.restore()
 }
 // Cylindrical surface, projected as narrow texture strips. Each strand carries
 // a different angular velocity, radius, pitch and phase.
 function stream(i,back){
  const age=ease(1+i*.06,1.75+i*.08), end=ease(2.89+i*.1,3.55+i*.1)
  if(!age||end===1)return
  const phase=4.8*t+i*2.4, radius=(.46*(1-age)+w*.73*age)*(1-.35*end)
  const hub=.44+(x-.44)*age, level=.552+(y-.552)*age+(i-1)*(.05+.041*age)+end*.15
  ctx.save()
  ctx.globalAlpha=(1-end)*ease(1+i*.04,1.5+i*.06)
  for(let j=0;j<48;j++){
   const a=(j/48-.5)*Math.PI, z=Math.cos(a)*(back?-1:1)
   const theta=back?Math.PI-a:a
   const d=theta+phase
   const u=(d/(2*Math.PI)+2)%1
   const h=(.10+.19*age)*(1+.2*Math.sin(3*d))*(1-.6*end)
   const cy=level+.075*Math.sin(theta+.6*t)+.031*Math.sin(d*2)-.054*z
   const edge=Math.sin(Math.PI*(j+.5)/48)**.52
   ctx.globalAlpha=(1-end)*ease(1+i*.04,1.5+i*.06)*Math.min(1,edge*1.45)
   const left=hub+radius*Math.sin(a),right=hub+radius*Math.sin(a+Math.PI/48)
   ctx.drawImage(atlas,30+1160*(.5-.5*Math.cos(u*2*Math.PI)),687,24,529,left,cy-h*edge/2,right-left+.0016,h*edge)
  }
  ctx.restore()
 }
 function spray(front){
  for(const p of drops){
   if(p.front!==front)continue
   const dt=t-p.start
   if(dt<0||dt>p.life)continue
   const late=p.start>1.4,age=dt/p.life
   const dx=(late?x:.44)+p.vx*(.13+dt)*(late?.61:1)
   const dy=(late?target.y+target.h*(p.level-.5):.55)+dt*(p.vy+.57*dt)
   const size=p.r*(1-age*age)
   ctx.save()
   ctx.globalAlpha=Math.min(1,dt*12,(1-age)*5)
   ctx.drawImage(atlas,1061,731,42,46,dx-size,dy-size,size*2,size*2)
   ctx.restore()
  }
 }
 spray(false)
 if(t<1.85){piece(-1);piece(1)}
 // Only the portion below the reveal edge is visible behind the can.
 ctx.save()
 ctx.beginPath();ctx.rect(-2,y,5,4);ctx.clip()
 stream(2,true)
 ctx.restore()
 if(t>.22&&t<1.92){
  const burst=1-Math.pow(1-ease(.22,1.2),2)
  for(let i=0;i<2;i++){
   ctx.save();ctx.translate(.44,.55);ctx.rotate((i?1:-1)*(.04+split*.19))
   ctx.scale((i?-1:1)*(.34+.94*burst),(.02+.33*burst)*(1-.7*ageOut()))
   ctx.globalAlpha=ease(.22,.49)*(1-ageOut())
   ctx.drawImage(atlas,0,684,1254,540,-.5,-.5,1,1);ctx.restore()
  }
 }
 function ageOut(){return ease(1.06,1.92)}
 stream(0,false)
 if(t>1.1&&t<3.84){
  ctx.save()
  ctx.translate(x,y+.03)
  ctx.rotate(-.22+.27*Math.cos(t*5))
  const sw=w*(2.12+.26*Math.sin(5*t))
  ctx.globalAlpha=ease(1.1,1.59)*(1-ease(3.08,3.84))
  ctx.drawImage(atlas,0,684,1254,540,-sw/2,-sw*.21,sw,sw*.42)
  ctx.restore()
 }
 spray(true)
 return pour
}
function particles(){
 let seed=29
 const r=()=>((seed=seed*16807%2147483647)/2147483647)
 return Array.from({length:105},(_,i)=>{
  const level=r(),late=i>60
  return {front:r()>.43,start:late?1.5+1.8*level:.25+.58*r(),vx:(r()>.5?1:-1)*(.21+.61*r()),vy:-.99+1.22*r(),life:.54+.88*r(),r:.003+.016*r()**3,level}
 })
}

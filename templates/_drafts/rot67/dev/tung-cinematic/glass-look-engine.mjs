function fractureLook(){
 let seed=67041;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const lines=[],core=[],dust=[];
 const polar=(r,a)=>[Math.cos(a)*r,Math.sin(a)*r],add=(p,q)=>[p[0]+q[0],p[1]+q[1]];
 // Radius normalized to short viewport dimension. Asymmetric long cracks, each with natural angular perturbation.
 const angles=[.12,.63,1.29,1.87,2.63,3.08,3.87,4.57,5.34,5.87];
 const lengths=[.18,.113,.215,.086,.157,.23,.097,.195,.143,.082];
 const path=(id,pts,width,light,kind)=>lines.push({id,pts,width,light,kind});
 const rays=[];
 for(let i=0;i<angles.length;i++){
  let a=angles[i]+(rnd()-.5)*.16, p=polar(.006+rnd()*.009,a),pts=[[0,0],p],n=5+Math.floor(rnd()*4),len=lengths[i];
  for(let j=1;j<=n;j++){
   a+=(rnd()-.5)*.43;
   p=add(p,polar(len/n*(.72+.55*rnd()),a));pts.push(p);
  }
  path("primary-"+i,pts,.82+rnd()*.4,.2+.8*rnd(),"primary");rays.push(pts);
  for(let j=2;j<n;j+=2+(i%2)){
   if(rnd()<.2)continue;
   const p0=pts[j],p1=pts[j+1],dir=Math.atan2(p1[1]-p0[1],p1[0]-p0[0])+((i+j)%2?1:-1)*(.52+rnd()*.86),l=.012+rnd()*.035;
   const b=[p0,add(p0,polar(l*.37,dir)),add(p0,polar(l*.76,dir+(rnd()-.5)*.45)),add(p0,polar(l,dir+(rnd()-.5)*.52))];
   path("branch-"+i+"-"+j,b,.40+rnd()*.35,.15+.62*rnd(),"branch");
  }
 }
 // Interrupted cross-cracks near centre: irregular, no concentric ring or polygon cell pattern.
 for(let i=0;i<rays.length;i++){
  if(i===2||i===6||i===9)continue;
  const a=rays[i][2+(i%2)],b=rays[(i+1)%rays.length][1+(i%3===0?1:0)];
  const mid=[(a[0]+b[0])*.50+(rnd()-.5)*.009,(a[1]+b[1])*.50+(rnd()-.5)*.009];
  path("cross-"+i,[a,mid,b],.52+rnd()*.29,.15+rnd()*.68,"cross");
 }
 // Tiny compression fissures and reflective crushed glass, not a white opaque star.
 for(let i=0;i<54;i++){
  const a=rnd()*Math.PI*2,r=.004+Math.pow(rnd(),1.7)*.040,p=polar(r,a),l=.002+rnd()*.011;
  const q=add(p,polar(l,a+(rnd()-.5)*2.8));
  path("micro-"+i,[p,q],.25+rnd()*.40,.22+rnd()*.65,"micro");
 }
 for(let i=0;i<29;i++){
  const a=rnd()*Math.PI*2,r=.002+Math.pow(rnd(),1.5)*.021,p=polar(r,a),s=.001+rnd()*.004;
  core.push({p,s,a:rnd()*Math.PI,light:.14+rnd()*.52});
 }
 for(let i=0;i<75;i++){
  const p=polar(.018+Math.pow(rnd(),1.7)*.18,rnd()*Math.PI*2);
  dust.push({p,r:.00035+rnd()*.0009,light:.07+rnd()*.18});
 }
 return {seed:67041,lines,core,dust};
}
function glassPoint(p,w,h){const s=Math.min(w,h);return [w*.53+p[0]*s,h*.52+p[1]*s]}
function glassRender(ctx,background,w,h,mesh,mode="cracked",intensity=1){
 const size=Math.min(w,h),pixel=Math.max(.65,Math.min(1.6,size/520)),a=mode==="bare"?0:intensity;
 ctx.clearRect(0,0,w,h);ctx.drawImage(background,0,0,w,h);
 if(!a)return;
 // Glass remains transmissive; only faint directional reflections over intact surface.
 let g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,`rgba(174,208,221,${.055*a})`);g.addColorStop(.19,`rgba(174,208,221,${.018*a})`);g.addColorStop(.48,"rgba(174,208,221,0)");g.addColorStop(.80,"rgba(174,208,221,0)");g.addColorStop(1,`rgba(166,204,220,${.028*a})`);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 g=ctx.createLinearGradient(w*.12,h*.17,w*.48,h*.58);g.addColorStop(0,"rgba(226,244,248,0)");g.addColorStop(.34,`rgba(226,244,248,${.013*a})`);g.addColorStop(.42,`rgba(226,244,248,${.045*a})`);g.addColorStop(.53,`rgba(226,244,248,${.012*a})`);g.addColorStop(.66,"rgba(226,244,248,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 if(mode==="intact")return;
 const pt=p=>glassPoint(p,w,h),[cx,cy]=pt([0,0]);
 function line(p,q){ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(...q)}
 // Narrow bands beside the fissures refract the actual scene behind the pane.
 // Each segment samples the unmodified background, not an accumulated copy.
 ctx.lineCap="round";ctx.lineJoin="round";
 for(const f of mesh.lines){
  for(let j=0;j<f.pts.length-1;j++){
   const p=pt(f.pts[j]),q=pt(f.pts[j+1]),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);if(l<.1)continue;
   const nx=-dy/l,ny=dx/l,fade=1-.68*j/Math.max(1,f.pts.length-1),thick=pixel*f.width*fade;
   const glint=Math.max(0,(-nx*.65-ny*.76))*.72+.15;
   if(f.kind!=="micro"&&l>2*pixel){
    const ribbon=Math.max(.7,thick*1.8),shift=(1.0+f.light*1.9)*pixel;
    ctx.save();ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(q[0],q[1]);ctx.lineTo(q[0]+nx*ribbon,q[1]+ny*ribbon);ctx.lineTo(p[0]+nx*ribbon,p[1]+ny*ribbon);ctx.closePath();ctx.clip();
    ctx.globalAlpha=.64*a;ctx.drawImage(background,nx*shift,ny*shift,w,h);ctx.restore();
   }
   // Dark internal fracture edge, then directional silver-blue reflection.
   line(p,q);ctx.strokeStyle=`rgba(8,16,21,${(.29+.18*f.light)*a})`;ctx.lineWidth=Math.max(.45,thick*1.5);ctx.stroke();
   const offset=Math.max(.25,thick*.53);
   line([p[0]-nx*offset,p[1]-ny*offset],[q[0]-nx*offset,q[1]-ny*offset]);ctx.strokeStyle=`rgba(217,236,239,${(.16+f.light*glint*.65)*a*fade})`;ctx.lineWidth=Math.max(.27,thick*.69);ctx.stroke();
   if(f.kind==="primary"&&f.light>.65&&j%3===0){line([p[0]+dx*.18,p[1]+dy*.18],[p[0]+dx*.49,p[1]+dy*.49]);ctx.strokeStyle=`rgba(247,248,241,${.34*a})`;ctx.lineWidth=Math.max(.28,thick*.55);ctx.stroke()}
  }
 }
 // Local compression haze / small faceted glints at the point of contact. Glass still intact.
 const haze=ctx.createRadialGradient(cx,cy,0,cx,cy,.032*size);haze.addColorStop(0,`rgba(217,235,237,${.31*a})`);haze.addColorStop(.23,`rgba(188,218,222,${.16*a})`);haze.addColorStop(.62,`rgba(200,224,226,${.055*a})`);haze.addColorStop(1,"rgba(200,224,226,0)");ctx.fillStyle=haze;ctx.fillRect(cx-.033*size,cy-.033*size,.066*size,.066*size);
 for(const c of mesh.core){const [x,y]=pt(c.p),s=c.s*size;ctx.save();ctx.translate(x,y);ctx.rotate(c.a);ctx.beginPath();ctx.moveTo(-s,0);ctx.lineTo(.15*s,-s*.42);ctx.lineTo(s*.65,s*.42);ctx.closePath();ctx.fillStyle=`rgba(224,239,239,${c.light*a})`;ctx.fill();ctx.restore()}
 for(const d of mesh.dust){const [x,y]=pt(d.p);ctx.fillStyle=`rgba(212,230,231,${d.light*a})`;ctx.fillRect(x,y,Math.max(.3,d.r*size),Math.max(.3,d.r*size))}
}
export {fractureLook,glassPoint,glassRender};

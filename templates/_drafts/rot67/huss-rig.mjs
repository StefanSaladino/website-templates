// D07.1c — a rigid articulated cutout, not a screen-space image warp.
// Separate source-painted head/body, fixed shoes/hands, independent arms with
// two-bone inverse kinematics; the reconstructed background never moves.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const W=320,H=180;
const outline=[[19,121],[29,118],[40,109],[56,100],[67,95],[82,96],[101,98],[108,90],[111,83],[119,76],[131,74],[148,80],[158,89],[163,100],[167,106],[174,116],[175,139],[181,149],[177,155],[155,155],[145,139],[137,131],[117,137],[95,140],[97,153],[93,161],[83,165],[55,164],[51,155],[52,149],[39,151],[25,154],[19,150]];
const torso=[[29,119],[49,108],[61,102],[75,98],[94,99],[108,105],[120,116],[118,130],[103,136],[88,138],[66,142],[49,149],[29,150]];
const head=[[107,101],[110,89],[116,83],[113,79],[125,80],[125,74],[137,77],[148,82],[153,82],[159,91],[164,100],[160,112],[154,124],[146,132],[133,132],[120,125],[110,116]];
function path(ctx,points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
function cut(ctx,img,poly){ctx.save();path(ctx,poly);ctx.clip();ctx.drawImage(img,0,0,W,H);ctx.restore()}
function layer(img,poly){const c=document.createElement('canvas');c.width=W;c.height=H;cut(c.getContext('2d'),img,poly);return c}
function cleanPlate(img){
 const c=document.createElement('canvas');c.width=W;c.height=H;
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,W,H);
 const mask=document.createElement('canvas');mask.width=W;mask.height=H;const m=mask.getContext('2d');path(m,outline);m.fillStyle='#fff';m.fill();m.lineWidth=4;m.strokeStyle='#fff';m.stroke();
 const alpha=m.getImageData(0,0,W,H).data,plate=ctx.getImageData(0,0,W,H),d=plate.data,original=new Uint8ClampedArray(d);
 const isMasked=(x,y)=>alpha[(y*W+x)*4+3]>0;
 // Rebuild only formerly occluded pixels using corresponding static court
 // rows and neighboring wall/hedge samples; retain the actual party artwork.
 for(let y=0;y<H;y++){
  let x=0;while(x<W){
   if(!isMasked(x,y)){x++;continue}
   const a=x;while(x<W&&isMasked(x,y))x++;const b=x-1;
   const L=Math.max(0,a-1),R=Math.min(W-1,b+1);
   for(let k=a;k<=b;k++){
    const i=(y*W+k)*4,l=(y*W+L)*4,rr=(y*W+R)*4,f=(k-a+1)/(b-a+2);
    const nearCourt=clamp((y-128)/9);
    const sx=Math.min(318,190+((k*3+31)%42)),j=(y*W+sx)*4;
    const texture=(Math.sin(k*17.1+y*32.9)*3);
    for(let n=0;n<3;n++)d[i+n]=(original[l+n]*(1-f)+original[rr+n]*f)*(1-nearCourt)+original[j+n]*nearCourt+texture;
    d[i+3]=255;
   }
  }
 }
 // Feather only the reconstructed region. The background is invariant across reps.
 for(let pass=0;pass<2;pass++){const prev=new Uint8ClampedArray(d);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){if(!isMasked(x,y))continue;const i=(y*W+x)*4;for(let n=0;n<3;n++)d[i+n]=prev[i+n]*.5+(prev[i-4+n]+prev[i+4+n]+prev[i-W*4+n]+prev[i+W*4+n])*.125}}
 ctx.putImageData(plate,0,0);return c;
}
function elbow(a,b,l1,l2,sign){
 const dx=b[0]-a[0],dy=b[1]-a[1],d=clamp(Math.hypot(dx,dy),.1,l1+l2-.1),ux=dx/Math.hypot(dx,dy),uy=dy/Math.hypot(dx,dy);
 const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));
 return [a[0]+ux*x-uy*h*sign,a[1]+uy*x+ux*h*sign];
}
function block(ctx,a,b,width,far=false){
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.max(.1,Math.hypot(dx,dy)),nx=-dy/len*width/2,ny=dx/len*width/2;
 const q=[ [a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny] ];
 const offset=far?[3,-2]:[4,-3];
 const g=ctx.createLinearGradient(q[0][0],q[0][1],q[3][0],q[3][1]);g.addColorStop(0,far?'#946014':'#a86a13');g.addColorStop(.7,far?'#bd7d1e':'#e6ac35');g.addColorStop(1,far?'#e0a53b':'#f4cd64');
 path(ctx,q);ctx.fillStyle=g;ctx.fill();
 path(ctx,[q[3],q[2],[q[2][0]+offset[0],q[2][1]+offset[1]],[q[3][0]+offset[0],q[3][1]+offset[1]]]);ctx.fillStyle=far?'#c38b32':'#ffc65a';ctx.fill();
}
export function createHussRig(scene,onReady){
 const image=scene.querySelector('.huss-art'),canvas=scene.querySelector('.huss-pose'),ctx=canvas.getContext('2d');
 if(!ctx)return ()=>{};
 let bg=null,body=null,face=null,shoes=null,nearHand=null,farHand=null,last=-10;
 const pivot=[29,143];
 function render(push=0){
  if(!bg||Math.abs(push-last)<.006)return;last=push;
  // Rotation about the toe contact; a rigid plank from shoes through shoulders.
  // Extended elbows at the top and clearly bent elbows at the bottom.
  const angle=-.235+.35*push,cs=Math.cos(angle),sn=Math.sin(angle);
  const transform=([x,y])=>[pivot[0]+(x-pivot[0])*cs-(y-pivot[1])*sn,pivot[1]+(x-pivot[0])*sn+(y-pivot[1])*cs];
  const nearShoulder=transform([77,107]),farShoulder=transform([151,110]),nearWrist=[72,151],farWrist=[167,147];
  const nearElbow=elbow(nearShoulder,nearWrist,32,29,1),farElbow=elbow(farShoulder,farWrist,34,32,-1);
  ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.clearRect(0,0,W,H);ctx.drawImage(bg,0,0);
  // Ground contact shadow becomes shorter and darker during the downstroke.
  ctx.save();ctx.translate(100,153);ctx.scale(1,.17);const shadow=ctx.createRadialGradient(0,0,8,0,0,78);shadow.addColorStop(0,'rgba(12,7,17,'+(.29+.22*push)+')');shadow.addColorStop(1,'rgba(12,7,17,0)');ctx.fillStyle=shadow;ctx.fillRect(-80,-80,160,160);ctx.restore();
  block(ctx,farShoulder,farElbow,14,true);block(ctx,farElbow,farWrist,13,true);ctx.drawImage(farHand,0,0);
  ctx.save();ctx.translate(...pivot);ctx.rotate(angle);ctx.translate(-pivot[0],-pivot[1]);ctx.drawImage(body,0,0);ctx.drawImage(face,0,0);ctx.restore();
  ctx.drawImage(shoes,0,0);
  block(ctx,nearShoulder,nearElbow,23);block(ctx,nearElbow,nearWrist,21);ctx.drawImage(nearHand,0,0);
  scene.dataset.hussPose=push.toFixed(3);
  scene.dataset.hussRig='ready';scene.dataset.hussShoulderY=nearShoulder[1].toFixed(2);scene.dataset.hussHandY=String(nearWrist[1]);
 }
 image.decode().then(()=>{
  canvas.width=960;canvas.height=540;bg=cleanPlate(image);
  body=layer(image,torso);face=layer(image,head);
  shoes=layer(image,[[18,125],[29,120],[37,125],[37,146],[30,153],[18,151]]);
  nearHand=layer(image,[[55,145],[81,146],[94,150],[97,157],[90,164],[56,163],[51,155]]);
  farHand=layer(image,[[155,139],[173,139],[181,150],[177,155],[155,154]]);
  render(0);onReady?.();
 }).catch(()=>{scene.dataset.hussRig='fallback'});
 return render;
}

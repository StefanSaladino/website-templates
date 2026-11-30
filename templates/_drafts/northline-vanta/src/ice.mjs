// One bounded canvas behind the pads. No idle timer, no invented spray texture.
import {clamp,smooth} from './motion.mjs';
const ramp=(x,a,b)=>smooth((x-a)/(b-a));
export function iceState(p,t,direction,w,h,q){
 const opacity=clamp(q.ice);
 const strength=opacity*ramp(t,.27,.40)*(1-ramp(t,.62,.88))*(1-ramp(p,.80,.88));
 const side=direction<0?1:0, anchor=q.contact[side];
 return {opacity,strength,anchor,sign:direction<0?1:-1,travel:clamp((t-.33)/.58),w,h};
}
export function createIceLayer(canvas){
 const ctx=canvas.getContext('2d');let texture=null,cw=0,ch=0;
 function resize(w,h){const d=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt(900000/(w*h)));const a=Math.max(1,Math.round(w*d)),b=Math.max(1,Math.round(h*d));if(a!==cw||b!==ch){canvas.width=cw=a;canvas.height=ch=b}ctx.setTransform(cw/w,0,0,ch/h,0,0)}
 function clear(){canvas.hidden=true;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch)}
 function draw(q,s,photos){
  if(!s.opacity){clear();return}
  canvas.hidden=false;resize(s.w,s.h);ctx.clearRect(0,0,s.w,s.h);
  // The projected rink plane follows the same ground coordinate as pad contact.
  const plane=ctx.createLinearGradient(0,q.ground-12,0,s.h);plane.addColorStop(0,'rgba(161,197,215,0)');plane.addColorStop(.34,'rgba(161,197,215,'+(.20*s.opacity)+')');plane.addColorStop(1,'rgba(118,154,176,'+(.32*s.opacity)+')');ctx.fillStyle=plane;ctx.fillRect(0,q.ground-12,s.w,s.h-q.ground+12);
  for(let i=0;i<2;i++){
   const v=q.pads[i], c=q.contact[i],rad=v.a*Math.PI/180,span=Math.abs(Math.cos(rad))*v.w+Math.abs(Math.sin(rad))*v.h;
   // Contact shadow: bounded, soft, low contrast, under original image.
   ctx.save();ctx.translate(v.x,c.y+.8);ctx.scale(Math.max(1,span*.52),Math.max(1,Math.min(4,s.h*.012)));
   const g=ctx.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(5,15,23,'+(.42*s.opacity)+')');g.addColorStop(1,'rgba(5,15,23,0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
   // Narrow reflection clipped to floor. Same recoloured source, not a duplicate product pose.
   const depth=Math.min(24,s.h*.08,s.h-c.y);if(depth>1){ctx.save();ctx.beginPath();ctx.rect(0,c.y,s.w,depth);ctx.clip();ctx.globalAlpha=.065*s.opacity;ctx.translate(v.x,c.y*2-v.y);ctx.scale(1,-1);ctx.rotate(rad);ctx.drawImage(photos[i],-v.w/2,-v.h/2,v.w,v.h);ctx.restore()}
  }
  // A photo sprite is optional and must be explicitly supplied from the same origin.
  // Never replace it with procedural snow or load an external image at runtime.
  if(texture&&s.strength>0){const width=Math.min(s.w*.45,180)*(0.65+s.travel*.45),height=width*texture.height/texture.width;ctx.save();ctx.translate(s.anchor.x+s.sign*width*.34,s.anchor.y-height*.29);ctx.scale(-s.sign,1);ctx.globalAlpha=s.strength*.72;ctx.drawImage(texture,-width/2,-height/2,width,height);ctx.restore()}
 }
 async function loadTexture(path){if(path!=='assets/preview/ice-spray.png')return false;const img=new Image();img.src=path;try{await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>1000000)return false;texture=img;return true}catch{return false}}
 return {draw,clear,loadTexture};
}

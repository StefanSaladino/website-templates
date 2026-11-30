// One bounded canvas behind the pads. No idle timer, no invented spray texture.
import {clamp,smooth} from './motion.mjs';
const ramp=(x,a,b)=>smooth((x-a)/(b-a));
export function iceState(p,t,direction,w,h,q){
 const opacity=clamp(q.ice);
 const strength=opacity*ramp(t,.18,.32)*(1-ramp(t,.70,.99))*(1-ramp(p,.80,.88));
 const side=direction<0?1:0, v=q.pads[side], anchor={x:v.x,y:q.ground};
 return {opacity,strength,anchor,sign:direction<0?1:-1,travel:clamp((t-.33)/.58),w,h};
}
export function createIceLayer(canvas,sprayCanvas){
 const ctx=canvas.getContext('2d'),spray=sprayCanvas.getContext('2d');let texture=null,cw=0,ch=0;
 function resize(w,h){const d=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt(900000/(w*h)));const a=Math.max(1,Math.round(w*d)),b=Math.max(1,Math.round(h*d));if(a!==cw||b!==ch){canvas.width=cw=a;canvas.height=ch=b;sprayCanvas.width=a;sprayCanvas.height=b}ctx.setTransform(cw/w,0,0,ch/h,0,0);spray.setTransform(cw/w,0,0,ch/h,0,0)}
 function clear(){sprayCanvas.hidden=true;spray.setTransform(1,0,0,1,0,0);spray.clearRect(0,0,cw,ch);canvas.hidden=true;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cw,ch)}
 function draw(q,s,photos){
  if(!s.opacity){clear();return}
  canvas.hidden=false;resize(s.w,s.h);ctx.clearRect(0,0,s.w,s.h);spray.clearRect(0,0,s.w,s.h);sprayCanvas.hidden=true;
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
  if(texture&&s.strength>.002){
   sprayCanvas.hidden=false;
   // The original extracted sprite has a sparse alpha channel. Three
   // offset copies of the same photograph add density, not synthetic flakes.
   // Composite in front of the pads, within their stage (never over copy).
   const width=Math.min(s.w*.64,300)*(0.78+s.travel*.35),height=width*texture.height/texture.width;
   const x=clamp(s.anchor.x+s.sign*width*.12,width*.28,s.w-width*.28);
   for(const [offset,raise,scale,alpha] of [[0,.42,1,1],[-.12,.62,.82,.80],[.10,.23,.72,.90]]){
    spray.save();spray.translate(x+s.sign*width*offset,s.anchor.y-height*raise);spray.scale(-s.sign,1);
    spray.globalAlpha=Math.min(1,s.strength*alpha*1.35);spray.drawImage(texture,-width*scale/2,-height*scale/2,width*scale,height*scale);spray.restore();
   }
  }
 }
 async function loadTexture(path){if(path!=='assets/preview/ice-spray.png')return false;const img=new Image();img.src=path;try{await img.decode();if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>1000000)return false;texture=img;return true}catch{return false}}
 return {draw,clear,loadTexture};
}

// Source-only articulated pushup. The source image itself is the exact top pose.
const W=320,H=180,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const outline=[[20,121],[31,118],[42,111],[57,105],[65,98],[74,95],[87,96],[99,99],[109,98],[108,89],[112,81],[119,77],[128,75],[136,76],[150,84],[158,93],[164,104],[169,110],[174,143],[180,147],[177,155],[157,156],[147,145],[145,132],[136,136],[114,138],[96,143],[98,153],[95,160],[56,163],[49,158],[47,146],[38,151],[23,153],[18,148]];
const body=[[25,122],[40,113],[57,105],[70,99],[90,96],[111,98],[108,89],[111,81],[119,76],[128,74],[138,77],[150,83],[158,93],[163,104],[160,115],[151,130],[137,134],[114,134],[104,130],[94,132],[86,134],[67,139],[42,146],[25,148]];
const nearUpper=[[55,111],[63,101],[72,95],[85,96],[98,103],[96,115],[91,129],[55,130]];
const nearLower=[[55,124],[91,123],[90,139],[95,148],[53,151],[50,143]];
const nearPalm=[[51,145],[91,145],[97,150],[96,156],[92,160],[56,162],[50,156]];
const farUpper=[[149,111],[157,105],[164,106],[169,112],[171,130],[148,130]];
const farLower=[[149,126],[171,124],[174,143],[178,148],[154,151],[148,145]];
const farPalm=[[154,145],[174,142],[180,148],[177,154],[158,155],[151,150]];
const feet=[[20,121],[29,118],[39,115],[44,122],[42,139],[36,148],[25,153],[18,147]];
function path(ctx,p){ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
function crop(img,p){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');path(g,p);g.clip();g.drawImage(img,0,0,W,H);return c}
function plate(img){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0,W,H);const mc=document.createElement('canvas');mc.width=W;mc.height=H;const m=mc.getContext('2d');path(m,outline);m.fillStyle='#fff';m.fill();m.lineWidth=3;m.strokeStyle='#fff';m.stroke();const a=m.getImageData(0,0,W,H).data;const im=g.getImageData(0,0,W,H),d=im.data,orig=new Uint8ClampedArray(d);const mask=(x,y)=>a[(y*W+x)*4+3]>0;
// Reconstruct occluded pixels from neighboring source pixels in the same scene.
// Preserve every pixel outside the actual character silhouette.
for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!mask(x,y))continue;let l=x,r=x,top=y;while(l>0&&mask(l,y))l--;while(r<W-1&&mask(r,y))r++;while(top>0&&mask(x,top))top--;const i=(y*W+x)*4,il=(y*W+l)*4,ir=(y*W+r)*4,it=(top*W+x)*4;const wl=1/Math.pow(Math.max(1,x-l),1.65),wr=1/Math.pow(Math.max(1,r-x),1.65),wt=y<130?1/Math.pow(Math.max(1,y-top),1.65):0;for(let n=0;n<3;n++)d[i+n]=(wl*orig[il+n]+wr*orig[ir+n]+wt*orig[it+n])/(wl+wr+wt)}
g.putImageData(im,0,0);return c}
function joint(a,b,l1,l2,side){const dx=b[0]-a[0],dy=b[1]-a[1],dist=Math.max(.01,Math.hypot(dx,dy)),d=clamp(dist,Math.abs(l1-l2)+.01,l1+l2-.01),ux=dx/dist,uy=dy/dist,along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));return [a[0]+along*ux-side*h*uy,a[1]+along*uy+side*h*ux]}
function bone(g,layer,a,b,A,B){const ax=b[0]-a[0],ay=b[1]-a[1],bx=B[0]-A[0],by=B[1]-A[1],len=Math.hypot(ax,ay),scale=Math.hypot(bx,by)/len;g.save();g.translate(...A);g.rotate(Math.atan2(by,bx));g.scale(scale,1);g.rotate(-Math.atan2(ay,ax));g.translate(-a[0],-a[1]);g.drawImage(layer,0,0);g.restore()}
export function createHussRig(scene,onReady){const img=scene.querySelector('.huss-art'),canvas=scene.querySelector('.huss-pose'),g=canvas.getContext('2d');if(!g)return ()=>{};let L=null,last=-1;const pivot=[29,143],nS=[77,103],nE=[73,125],nW=[73,148],fS=[159,111],fE=[160,129],fW=[164,148];function render(push=0){if(!L||Math.abs(push-last)<.004)return;last=push;g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);g.clearRect(0,0,W,H);const angle=.185*push,cs=Math.cos(angle),sn=Math.sin(angle),move=([x,y])=>[pivot[0]+(x-pivot[0])*cs-(y-pivot[1])*sn,pivot[1]+(x-pivot[0])*sn+(y-pivot[1])*cs];const ns=move(nS),fs=move(fS),ne=joint(ns,nW,Math.hypot(nE[0]-nS[0],nE[1]-nS[1]),Math.hypot(nW[0]-nE[0],nW[1]-nE[1]),1),fe=joint(fs,fW,Math.hypot(fE[0]-fS[0],fE[1]-fS[1]),Math.hypot(fW[0]-fE[0],fW[1]-fE[1]),-1);
// All moving visible surfaces come from the approved source image, never painted replacement geometry.
g.drawImage(L.plate,0,0);bone(g,L.fu,fS,fE,fs,fe);bone(g,L.fl,fE,fW,fe,fW);g.drawImage(L.fp,0,0);g.save();g.translate(...pivot);g.rotate(angle);g.translate(-pivot[0],-pivot[1]);g.drawImage(L.body,0,0);g.restore();g.drawImage(L.feet,0,0);bone(g,L.nu,nS,nE,ns,ne);bone(g,L.nl,nE,nW,ne,nW);g.drawImage(L.np,0,0);
// At full extension, use the exact unmodified source; blend only within a tiny entry range.
if(push<.08){g.save();g.globalAlpha=1-push/.08;g.drawImage(img,0,0,W,H);g.restore()}
scene.dataset.hussPose=push.toFixed(3);scene.dataset.hussRig='ready';scene.dataset.hussShoulderY=ns[1].toFixed(2);scene.dataset.hussHandY=String(nW[1]);}
img.decode().then(()=>{canvas.width=960;canvas.height=540;L={plate:plate(img),body:crop(img,body),nu:crop(img,nearUpper),nl:crop(img,nearLower),np:crop(img,nearPalm),fu:crop(img,farUpper),fl:crop(img,farLower),fp:crop(img,farPalm),feet:crop(img,feet)};render(0);onReady?.()}).catch(()=>{scene.dataset.hussRig='fallback'});return render}

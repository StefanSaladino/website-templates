// Native source calibrated from SHA256 c39f8c4f3460cc20cde1eb0715149fcdfd449493f21c46716c72df66acc021de.
// Simplified measured alpha outline (2.3 native-pixel tolerance). Preserve
// boot tabs and real pad asymmetry. Rounded quadratic Bezier joins replace
// staircase cutout noise; no change to interior RGB or original files.
const PATHS={
 pair:[[222,28],[217,32],[208,63],[193,167],[190,169],[169,393],[170,419],[167,422],[160,660],[166,922],[162,961],[150,1007],[156,1094],[148,1153],[150,1177],[146,1178],[144,1190],[146,1204],[164,1212],[170,1208],[301,1212],[328,1210],[331,1223],[339,1225],[482,1225],[483,1208],[542,1208],[547,1204],[577,1198],[603,1181],[659,1186],[689,1204],[758,1204],[758,1219],[906,1219],[911,1202],[938,1206],[987,1202],[1081,1208],[1086,1212],[1096,1210],[1104,1186],[1100,1088],[1106,1050],[1106,1018],[1098,988],[1094,953],[1098,537],[1093,383],[1077,176],[1067,133],[1060,76],[1044,32],[1028,26],[1002,30],[784,32],[685,38],[653,45],[639,57],[632,69],[621,45],[590,34],[355,24],[243,24]],
 left:[[81,2],[73,8],[64,39],[49,143],[46,145],[25,369],[16,636],[22,898],[18,937],[6,983],[12,1070],[4,1129],[6,1153],[2,1154],[0,1174],[6,1184],[20,1188],[26,1184],[157,1188],[184,1186],[187,1199],[195,1201],[338,1201],[339,1184],[398,1184],[403,1180],[433,1174],[449,1162],[464,1157],[472,1126],[473,1097],[480,1076],[486,1025],[487,951],[482,842],[485,626],[483,593],[480,588],[485,376],[482,197],[485,195],[485,33],[477,21],[446,10],[211,0]],
 right:[[404,0],[373,4],[155,6],[56,12],[24,19],[8,35],[3,124],[6,175],[4,324],[9,675],[4,924],[5,1074],[17,1154],[21,1159],[30,1160],[60,1178],[129,1178],[129,1193],[277,1193],[282,1176],[309,1180],[358,1176],[452,1182],[457,1186],[467,1184],[471,1178],[475,1160],[471,1062],[477,1024],[477,992],[469,962],[465,927],[469,511],[464,357],[452,183],[438,107],[437,83],[425,27],[415,6]]
};
const sizes={pair:[1250,1250],left:[488,1202],right:[478,1195]};
function toward(a,b,d){const l=Math.hypot(b[0]-a[0],b[1]-a[1]);const t=Math.min(.38,d/(l||1));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
export function contourPlan(data,w,h,key){
 const pts=PATHS[key],size=sizes[key];if(!pts||w!==size[0]||h!==size[1]||data.length!==w*h*4)throw Error('Unmatched calibrated contour');
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#fff';ctx.beginPath();
 for(let i=0;i<pts.length;i++){const p=pts[i],prev=pts[(i+pts.length-1)%pts.length],next=pts[(i+1)%pts.length],a=toward(p,prev,7),b=toward(p,next,7);if(!i)ctx.moveTo(a[0]+.5,a[1]+.5);else ctx.lineTo(a[0]+.5,a[1]+.5);ctx.quadraticCurveTo(p[0]+.5,p[1]+.5,b[0]+.5,b[1]+.5);}
 ctx.closePath();ctx.fill();const mask=ctx.getImageData(0,0,w,h).data,indices=[],alpha=[],pigment=[];let oldArea=0,newArea=0,unmatched=0;
 for(let i=0;i<w*h;i++){const a=data[i*4+3],v=mask[i*4+3];oldArea+=a;newArea+=v;if(a===v)continue;let q=i;
  // When the contour restores a small rough indentation, use the closest
  // real opaque photograph pixel. Never extend beyond 7 native pixels.
  if(v>a&&a<224){const x=i%w,y=Math.floor(i/w);let best=50;q=-1;for(let dy=-7;dy<=7;dy++)for(let dx=-7;dx<=7;dx++){const xx=x+dx,yy=y+dy,s=dx*dx+dy*dy;if(s>=best||xx<0||xx>=w||yy<0||yy>=h)continue;const j=yy*w+xx;if(data[j*4+3]>=224){q=j;best=s;}}if(q<0){unmatched++;continue;}}
  indices.push(i);alpha.push(v);pigment.push(q);
 }
 if(unmatched>100||Math.abs(newArea-oldArea)/oldArea>.01)throw Error('Contour drift exceeds calibration: '+JSON.stringify({key,unmatched,oldArea,newArea}));
 return {indices:Uint32Array.from(indices),alpha:Uint8Array.from(alpha),pigment:Uint32Array.from(pigment),metrics:{key,unmatched,areaDrift:Math.abs(newArea-oldArea)/oldArea,changed:indices.length}};
}
export function paintContour(data,plan){const out=new Uint8ClampedArray(data);for(let j=0;j<plan.indices.length;j++){const p=plan.indices[j]*4,q=plan.pigment[j]*4;if(p!==q&&plan.alpha[j])out.set(data.subarray(q,q+3),p);out[p+3]=plan.alpha[j];}return out;}

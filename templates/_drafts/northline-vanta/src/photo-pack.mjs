// Local manifest only. No remote photos or inferred manufacturer zones.
export function validatePack(p,w,h){
 if(!p||p.publish!==true||p.previewOnly!==true||p.sourceImage!=='front-pair.png'||p.size?.[0]!==w||p.size?.[1]!==h)throw Error('Local manifest does not match source photo');
 const boxes=p.splitBoxes,pts=p.splitSeam;
 if(p.splitInnerEdges)for(const side of ['left','right']){const q=p.splitInnerEdges[side];if(!Array.isArray(q)||q.length<2||q[0][0]!==0||q.at(-1)[0]!==h||q.some((v,i)=>!Array.isArray(v)||v.length!==2||!v.every(Number.isInteger)||v[1]<=0||v[1]>=w||(i&&v[0]<=q[i-1][0])))throw Error('Invalid independent inner contour');}
 if(!Array.isArray(pts)||pts.length<2||pts[0][0]!==0||pts.at(-1)[0]!==h||pts.some((v,i)=>!Array.isArray(v)||v.length!==2||!v.every(Number.isInteger)||v[1]<=0||v[1]>=w||(i&&v[0]<=pts[i-1][0])))throw Error('Invalid centre seam');
 for(const name of ['left','right']){
  const b=boxes?.[name];if(!Array.isArray(b)||b.length!==4||!b.every(Number.isInteger)||b[0]<0||b[1]<0||b[2]>w||b[3]>h||b[2]<=b[0]||b[3]<=b[1])throw Error('Invalid pad bounds');
 }
 return p;
}
export function seamAt(pts,y){
 let i=1;while(i<pts.length-1&&y>pts[i][0])i++;
 const [a,b]=[pts[i-1],pts[i]];return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);
}
export function extractPad(data,w,h,pack,side){
 const [x0,y0,x1,y1]=pack.splitBoxes[side],width=x1-x0,height=y1-y0,out=new Uint8ClampedArray(width*height*4);
 for(let y=y0;y<y1;y++){const seam=seamAt(pack.splitSeam,y),inner=pack.splitInnerEdges?.[side]?seamAt(pack.splitInnerEdges[side],y):seam;for(let x=x0;x<x1;x++){if((x<seam)!==(side==='left'))continue;if(side==='left'?x>inner:x<inner)continue;const a=(y*w+x)*4,b=((y-y0)*width+x-x0)*4;out.set(data.subarray(a,a+4),b)}}
 return {data:out,width,height};
}
export function decodeMask(img,w,h){
 if(img.width!==w||img.height!==h)throw Error('Mask dimensions must match the original photograph.');
 const m=new Uint8Array(w*h);let sum=0;
 for(let i=0;i<m.length;i++){const j=i*4;if(Math.max(img.data[j],img.data[j+1],img.data[j+2])-Math.min(img.data[j],img.data[j+1],img.data[j+2])>3)throw Error('Mask must be grayscale.');m[i]=Math.round(img.data[j]*img.data[j+3]/255);sum+=m[i]}
 if(!sum)throw Error('Mask is empty.');return m;
}

// This is a presentation status, never evidence of licence or trademark clearance.
export function brandingStatus(manifest){const b=manifest?.branding;return b?.brand==='NORTHLINE'&&b?.model==='VANTA'&&Array.isArray(b.report)&&b.report.length===6?'rebrand-candidate':'original-or-unverified'}

const legSpecs=[{"id":"near","hip":[526,924],"ankle":[540,1282],"foot":[445,1419],"contour":"M482 923 L586 923 L587 1196 L606 1284 L612 1341 L578 1392 L505 1413 L414 1439 L303 1448 L299 1371 L405 1328 L461 1300 L479 1256 Z","rows":[{"c":[526,923],"l":[474,923],"r":[586,923]},{"c":[526,981],"l":[475,981],"r":[585,981]},{"c":[530,1043],"l":[478,1043],"r":[585,1043]},{"c":[535,1160],"l":[478,1160],"r":[590,1160]},{"c":[540,1282],"l":[458,1282],"r":[610,1282]},{"c":[493,1343],"l":[300,1343],"r":[616,1343]},{"c":[445,1448],"l":[293,1448],"r":[616,1448]}]},{"id":"far","hip":[651,924],"ankle":[651,1291],"foot":[650,1431],"contour":"M603 923 L710 923 L714 1255 L733 1310 L769 1380 L769 1448 L538 1448 L535 1405 L565 1346 L601 1294 L613 1240 Z","rows":[{"c":[651,923],"l":[598,923],"r":[715,923]},{"c":[651,981],"l":[598,981],"r":[715,981]},{"c":[651,1049],"l":[598,1049],"r":[715,1049]},{"c":[651,1160],"l":[598,1160],"r":[720,1160]},{"c":[651,1291],"l":[590,1291],"r":[743,1291]},{"c":[651,1350],"l":[541,1350],"r":[773,1350]},{"c":[650,1448],"l":[534,1448],"r":[776,1448]}]}];
function entranceState(time){
 const t=Math.min(1.02,Math.max(0,Number(time)||0));
 const smooth=(a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
 const lift=(a,b,h)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return h*Math.sin(Math.PI*u)**2};
 const lead=smooth(.05,.36),trail=smooth(.38,.65),approach=smooth(.04,.73),settle=smooth(.65,.78);
 // Two successive lateral foot placements. Support foot remains fixed in scene coordinates.
 const root=150*(1-.46*smooth(.04,.36)-.54*smooth(.38,.65));
 const near={x:150*(1-lead),y:-lift(.05,.36,39),bend:lift(.05,.36,24)};
 const far={x:150*(1-trail),y:-lift(.38,.65,33),bend:-lift(.38,.65,21)};
 const bob=-8*lift(.05,.36,1)-6*lift(.38,.65,1)+5*lift(.63,.78,1);
 const lean= -1.8*lift(.05,.36,1)+1.3*lift(.38,.65,1);
 return {t,root,bob,lean,near,far,approach,settle,phase:t<.05?"Anticipation":t<.36?"Lead foot placement":t<.38?"Transfer":t<.65?"Trailing foot placement":t<.78?"Settle": "Held stare",ended:t>=1.02};
}
function rootPoint(p,s){const a=s.lean*Math.PI/180,c=Math.cos(a),n=Math.sin(a),x=p[0]-590,y=p[1]-918;return [590+s.root+x*c-y*n,918+s.bob+x*n+y*c]}
function legRows(spec,s){
 const f=s[spec.id],result=[];
 for(const row of spec.rows){
  const u=Math.max(0,Math.min(1,(row.c[1]-spec.hip[1])/(spec.ankle[1]-spec.hip[1])));
  const blend=u*u*(3-2*u),bend=Math.sin(Math.PI*u)*f.bend;
  const transform=p=>{const r=rootPoint(p,s);return [r[0]*(1-blend)+(p[0]+f.x)*blend+bend,r[1]*(1-blend)+(p[1]+f.y)*blend]};
  result.push({l:row.l,r:row.r,L:transform(row.l),R:transform(row.r)});
 }
 return result;
}
function affine(a,b,c,A,B,C){const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],d=x*v-u*y;if(Math.abs(d)<1e-8)throw Error("degenerate");const X=B[0]-A[0],Y=B[1]-A[1],U=C[0]-A[0],V=C[1]-A[1],p=(X*v-U*y)/d,q=(Y*v-V*y)/d,r=(U*x-X*u)/d,s=(V*x-Y*u)/d;return [p,q,r,s,A[0]-p*a[0]-r*a[1],A[1]-q*a[0]-s*a[1]]}
function mesh(spec,s){const rows=legRows(spec,s),out=[];for(let i=0;i<rows.length-1;i++){const a=rows[i],b=rows[i+1];for(const [src,dst] of [[[a.l,a.r,b.l],[a.L,a.R,b.L]],[[a.r,b.r,b.l],[a.R,b.R,b.L]]])out.push({src,dst,m:affine(...src,...dst)})}return out}
function cameraBox(w,h,s,diagnostic=false){
 const a=w/h,portrait=a<.8;
 // Keep entire step visible in wide staging, then settle into R01a-like medium close-up.
 const startH=diagnostic?1625:portrait?1645:1550,endH=diagnostic?1625:portrait?1125:1120;
 const height=startH+(endH-startH)*s.approach;
 const width=height*a,center=diagnostic?565:565+(.5*s.root)*(1-s.approach);
 const y=diagnostic?-60:-50+(portrait?25:0)*s.approach;
 return [center-width/2,y,width,height];
}

export {entranceState,mesh,cameraBox,legSpecs};

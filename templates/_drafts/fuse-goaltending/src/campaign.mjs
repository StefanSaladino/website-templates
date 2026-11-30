import {clamp,smooth,createSlideClock} from './motion.mjs';
const mix=(a,b,t)=>a+(b-a)*t, range=(p,a,b)=>smooth((p-a)/(b-a));
const beats=[{p:0,x:.5,y:.5,h:.84,g:.018,a:2},{p:.17,x:.5,y:.57,h:.87,g:.055,a:6},{p:.36,x:.29,y:.5,h:.73,g:.04,a:2},{p:.51,x:.28,y:.61,h:.64,g:.035,a:0},{p:.79,x:.28,y:.61,h:.64,g:.035,a:0},{p:1,x:.5,y:.55,h:.83,g:.02,a:1}];
export const chapters=[
 ['VANTA / GOALTENDING','OWN THE\nCREASE.','Control the ice. Make every movement count.'],
 ['THE CONSTRUCTION','BUILT TO\nHOLD.','A real profile. A deliberate shape.'],
 ['THE MOVEMENT','ACROSS\nTHE ICE.','Own your movement. Across the crease.'],
 ['NORTHLINE / VANTA','THE ICE\nIS YOURS.','Make every save your own.']
];
export function campaignFrame(p,elapsed,w,h,ratios){
 p=clamp(p);let i=0;while(i<beats.length-2&&p>beats[i+1].p)i++;
 const a=beats[i],b=beats[i+1],u=range(p,a.p,b.p),v=Object.fromEntries(['x','y','h','g','a'].map(k=>[k,mix(a[k],b[k],u)]));
 const detail=range(p,.27,.35)*(1-range(p,.42,.49)),margin=8,angle=v.a*Math.PI/180;
 const gap=Math.min(w*v.g,32),available=w*(1-.38*detail),rotated=ratios.map(r=>Math.abs(Math.cos(angle))*r+Math.abs(Math.sin(angle))),vert=Math.max(...ratios.map(r=>Math.abs(Math.cos(angle))+Math.abs(Math.sin(angle))*r));
 const ph=Math.max(1,Math.min(h*v.h,(available-gap-2*margin)/(rotated[0]+rotated[1]),(h-2*margin)/vert)),ww=ratios.map(r=>r*ph),half=(ww[0]+ww[1]+gap)/2,ext=ph*Math.abs(Math.sin(angle))/2+margin;
 let cx=clamp(w*v.x,half+ext,Math.max(half+ext,available-half-ext));
 const room=Math.max(0,w-half-ext-cx);
 cx+=Math.min(w*.43,room)*smooth(elapsed)*range(p,.50,.55)*(1-range(p,.79,1));
 const cy=clamp(h*v.y,ph*vert/2+margin,h-ph*vert/2-margin);
 return {pads:[{x:cx-half+ww[0]/2,y:cy,w:ww[0],h:ph,a:-v.a},{x:cx+half-ww[1]/2,y:cy,w:ww[1],h:ph,a:v.a}],detail,chapter:p<.21?0:p<.50?1:p<.85?2:3,light:range(p,.12,.26)*(1-range(p,.42,.53)),ice:range(p,.42,.53)*(1-range(p,.78,.92))};
}
export function campaignClock(){const clock=createSlideClock(1850);return {observe:(p,now)=>clock.observe(p>=.56?1:p<=.48?0:.5,now),visibility:(v,now)=>clock.visibility(v,now)}}

import {samplePose} from './camera.mjs';import {productionPose} from './production-math.mjs';
export const ROUTES=['home','technology','services','projects','contact'];
export const END={home:.24,technology:1,services:3,projects:4,contact:5};
export const clamp=x=>Math.max(0,Math.min(1,x));
export const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
export function worldPose(t,mobile=false){if(t<=1)return samplePose(t,mobile);if(t<=2)return productionPose(t-1,mobile);if(t===3)return mobile?{p:[5.5,3.8,-10.5],v:[1.2,2.2,-15],fov:65}:{p:[6.3,4.5,-9.3],v:[.8,2.2,-15.4],fov:60};if(t===4)return mobile?{p:[1.45,3,-12.0],v:[0,2.1,-12.4],fov:57}:{p:[2.6,3.05,-12.5],v:[0,2.4,-12.4],fov:42};return mobile?{p:[6.6,2.1,-17.9],v:[6.6,1.9,-22.2],fov:54}:{p:[7.3,2.2,-17.9],v:[6.05,2.05,-22.4],fov:48};}
export function effect(from,to,extra=false){if(!extra&&((from==='home'&&to==='technology')||(from==='technology'&&to==='home')))return 'traversal';if((from==='technology'&&to==='services')||(from==='services'&&to==='technology'))return 'housing';if((from==='services'&&to==='projects')||(from==='projects'&&to==='services'))return 'welding';return 'shutter';}
// At the midpoint the camera may change location only behind fully closed opaque machinery.
export function gateState(p,initial=0){p=clamp(p);const cover=p<.46?initial+(1-initial)*smooth(p/.46):p<=.56?1:1-smooth((p-.56)/.44);return {cover,swap:p>=.5};}
export function nudge(q,n){const d=q.v.map((x,i)=>x-q.p[i]),l=Math.hypot(...d)||1;return {...q,p:q.p.map((x,i)=>x+n*d[i]/l)};}

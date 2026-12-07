// Continuous monotone cubic camera rails, with shared derivatives at intermediate knots.
const shots=[
{t:0,p:[6.2,1.65,10.8],v:[1.65,2.95,-2.6],m:[4.35,1.95,11.8],mv:[2.2,2.4,-.8],f:43,mf:53},
{t:.24,p:[4.9,1.85,6.8],v:[1.55,2.85,-2.3],m:[3.75,2.1,7.7],mv:[2.0,2.15,-1.1],f:42,mf:53},
{t:.48,p:[.6,2.4,-.1],v:[0,2.4,-5.1],m:[.25,2.4,.55],mv:[0,2.4,-5.1],f:48,mf:55},
{t:.69,p:[0,2.4,-4.9],v:[0,2.4,-10.5],m:[0,2.4,-4.9],mv:[0,2.4,-10.5],f:58,mf:60},
{t:.85,p:[0,2.4,-8.5],v:[0,2.4,-12.4],m:[0,2.4,-8.05],mv:[0,2.4,-12.4],f:49,mf:55},
{t:1,p:[.1,2.62,-10.05],v:[-.6,2.37,-12.4],m:[0,2.48,-9.7],mv:[0,1.9,-12.4],f:45,mf:50}];
const clamp=x=>Math.max(0,Math.min(1,x));
function interp(values,t){let i=shots.findIndex((s,j)=>j<shots.length-1&&t>=s.t&&t<=shots[j+1].t);if(i<0)i=shots.length-2;const h=shots[i+1].t-shots[i].t,x=clamp((t-shots[i].t)/h),slope=j=>(values[j+1]-values[j])/(shots[j+1].t-shots[j].t),m=j=>{if(j===0||j===shots.length-1)return 0;const a=slope(j-1),b=slope(j);return a*b<=0?0:2*a*b/(a+b);};return (2*x*x*x-3*x*x+1)*values[i]+(x*x*x-2*x*x+x)*h*m(i)+(-2*x*x*x+3*x*x)*values[i+1]+(x*x*x-x*x)*h*m(i+1);}
export function samplePose(t,mobile=false){t=clamp(t);const vector=k=>[0,1,2].map(i=>interp(shots.map(s=>s[k][i]),t));return {p:vector(mobile?'m':'p'),v:vector(mobile?'mv':'v'),fov:interp(shots.map(s=>s[mobile?'mf':'f']),t)};}
export function routeProgress(from,to,p){p=clamp(p);const s=p*p*(3-2*p);return from+(to-from)*s;}

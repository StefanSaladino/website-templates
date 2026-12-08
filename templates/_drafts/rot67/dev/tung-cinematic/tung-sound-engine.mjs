function synthTung(spec){
 const rate=spec.sampleRate,out=new Float32Array(Math.round(spec.duration*rate)),tau=Math.PI*2;
 for(let j=0;j<spec.events.length;j++){const e=spec.events[j],start=Math.round(e.t*rate),len=Math.min(out.length-start,Math.round(e.d*rate));let seed=(spec.seed+Math.imul(j+1,2654435761))>>>0,low=0,mid=0,slow=0;
 for(let i=0;i<len;i++){const t=i/rate,u=i/Math.max(1,len-1);seed=(Math.imul(seed,1664525)+1013904223)>>>0;const n=seed/2147483648-1;low+=.13*(n-low);mid+=.54*(n-mid);slow+=.017*(n-slow);const hi=n-mid,band=mid-low,attack=Math.min(1,t/.0015),tail=Math.min(1,(1-u)*14);let v=0;
 if(e.type==="hit"){const f=e.f;v=.53*Math.sin(tau*f*t)*Math.exp(-t*15)+.24*Math.sin(tau*f*1.57*t+.15)*Math.exp(-t*24)+.16*Math.sin(tau*f*2.34*t)*Math.exp(-t*32)+.35*low*Math.exp(-t*38)+.21*hi*Math.exp(-t*145);}
 else if(e.type==="tick"){v=.31*Math.sin(tau*e.f*t)*Math.exp(-t*48)+.18*Math.sin(tau*e.f*1.61*t)*Math.exp(-t*62)+.33*hi*Math.exp(-t*48)+.21*band*Math.exp(-t*35);}
 else if(e.type==="burst"){v=(.62*hi+.72*band+.38*low)*Math.exp(-t*12)+.16*Math.sin(tau*e.f*t)*Math.exp(-t*39);}
 else if(e.type==="creak"){const phase=tau*(e.f*t+18*t*t)+.45*Math.sin(tau*17*t);v=(.47*Math.sin(phase)+.19*Math.sin(phase*2.03)+.21*band)*Math.sin(Math.PI*u)**1.5*(.7+.3*Math.sin(tau*13*t));}
 else if(e.type==="scrape"){v=(.50*hi+.55*band)*Math.sin(Math.PI*u)**1.5*(.68+.32*Math.sin(tau*27*t));}
 else if(e.type==="rush"){v=(.78*low+.66*band+.30*slow)*Math.sin(Math.PI*u)**1.2*(.4+.6*u);}
 else if(e.type==="muffle"){v=(.54*Math.sin(tau*e.f*t)+.85*slow)*Math.exp(-t*18);}
 out[start+i]+=e.a*v*attack*tail;
 }}
 let peak=0;for(const x of out)peak=Math.max(peak,Math.abs(x));const gain=peak>0?Math.min(1,spec.peak/peak):1;for(let i=0;i<out.length;i++)out[i]*=gain;return out;
}

function audioPosition(clock,start,offset,rate,duration){return Math.max(offset,Math.min(duration,offset+Math.max(0,clock-start)*rate))}
export {synthTung,audioPosition};

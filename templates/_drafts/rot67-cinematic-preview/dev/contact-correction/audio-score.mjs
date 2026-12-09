// R07 isolated score. All cue anchors are source-motion seconds; the R06d clock
// maps them to actual playback. No new media, voices, music or shared audio mutations.
import {synthTung} from '../../finale-cinematic-sound.mjs';
import {EVENTS} from './three-strike-mechanics.mjs';
import {CONTACT_TIME,LOCKED_END,CHARGE_END,CAUGHT_END} from './pull-motion.mjs';
import {playbackAt,END} from './stance-pacing-motion.mjs';
const events=[],markers=[];
const cue=(t,d,type,a,f)=>{const at=playbackAt(t),until=playbackAt(t+d);events.push({t:at,d:Math.max(.001,until-at),type,a,f})};
const mark=(id,t)=>markers.push({id,source:t,t:playbackAt(t)});
const impacts=[{a:.48,f:121,d:.35},{a:.63,f:96,d:.43},{a:.82,f:76,d:.52}];
for(const [i,e] of EVENTS.entries()){
 const x=impacts[i];mark(e.id,e.time);cue(e.time,x.d,'hit',x.a,x.f);
 cue(e.time+.009,.075,'tick',.095+i*.035,2450-i*230);
 cue(e.time+.034,.11,'tick',.045+i*.023,3100+i*170);
 if(i===1){cue(e.time+.075,.14,'tick',.085,1730);cue(e.time+.14,.10,'tick',.045,3750)}
}
const third=EVENTS[2].time;
mark('breach',third);cue(third,.32,'burst',.38,1700);
let seed=670731;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<24;i++){
 const t=third+.025+i*.035+random()*.025;
 cue(t,.075+random()*.10,'tick',(.12-i*.0032)*(.65+random()*.35),1250+random()*4300);
}
// Keep the inspection beat quiet: only faint wood movement, not a continuous drone.
cue(8.37,.22,'creak',.035,130);
for(const [i,offset] of [.41,.72,1.03,1.32].entries()){
 const t=LOCKED_END+offset;mark('foot-'+(i+1),t);
 cue(t,.15,'hit',.12+i*.035,110-i*10);cue(t+.012,.10,'tick',.025+i*.008,690+i*75);
}
mark('lens',CHARGE_END);cue(CHARGE_END+.10,.51,'rush',.15,450);
cue(12.47,.25,'creak',.075,145);
mark('grab',CONTACT_TIME);cue(CONTACT_TIME,.19,'hit',.29,96);cue(CONTACT_TIME+.02,.17,'creak',.13,116);
mark('tug',CAUGHT_END+.12);cue(CAUGHT_END+.10,.32,'rush',.27,500);
cue(CAUGHT_END+.20,.20,'scrape',.085,1600);cue(CAUGHT_END+.25,.35,'muffle',.21,55);
mark('blackout',13.86);
export const score={sampleRate:24000,duration:END,seed:670731,peak:.76,events:events.sort((a,b)=>a.t-b.t)};
export {markers};
export const SILENCE=playbackAt(13.86);
export function renderScore(){
 const pcm=synthTung(score),r=score.sampleRate,fadeStart=playbackAt(13.48);
 for(let i=Math.ceil(fadeStart*r);i<pcm.length;i++){
  const t=i/r,q=Math.max(0,Math.min(1,(t-fadeStart)/(SILENCE-fadeStart)));
  pcm[i]*=1-q*q*(3-2*q);
 }
 return pcm;
}
export function verifySound(){
 const pcm=renderScore(),r=score.sampleRate;let checks=0,peak=0,silent=0;
 const check=(v,m)=>{checks++;if(!v)throw Error(m)};
 check(pcm.length===Math.round(END*r),'score duration');
 for(let i=0;i<pcm.length;i++){const v=pcm[i];check(Number.isFinite(v),'non-finite PCM');peak=Math.max(peak,Math.abs(v));if(i>=Math.ceil(SILENCE*r)){check(v===0,'audio after blackout');silent++}}
 check(peak<=.761&&peak>.1,'headroom or empty mix');
 for(const m of markers)check(Math.abs(m.t-playbackAt(m.source))<1e-9,'cue drift '+m.id);
 for(const e of EVENTS){const i=Math.round(playbackAt(e.time)*r),span=pcm.subarray(i,i+Math.round(.025*r));check(span.some(x=>Math.abs(x)>.035),'missing strike '+e.id)}
 return {checks,peak,silentSamples:silent,duration:END,markers};
}

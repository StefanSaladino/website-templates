import {EVENTS,CONTACT} from './three-strike-mechanics.mjs';
export const center=Object.freeze([...CONTACT]);
// Coordinates in fractions of the shorter pane dimension. Deterministic, irregular radial
// fractures; each extension starts at an existing branch endpoint, not an independent star.
const primary=[
[[0,0],[.011,-.018],[.015,-.039],[.009,-.058],[.019,-.082]],
[[0,0],[.020,-.010],[.036,-.019],[.061,-.014],[.083,-.024]],
[[0,0],[.022,.012],[.034,.029],[.055,.035],[.075,.062]],
[[0,0],[.002,.021],[-.012,.043],[-.005,.064],[-.018,.090]],
[[0,0],[-.021,.013],[-.045,.015],[-.059,.034],[-.087,.042]],
[[0,0],[-.022,-.005],[-.044,-.023],[-.067,-.019],[-.085,-.035]],
[[0,0],[-.010,-.021],[-.027,-.040],[-.032,-.063]]
];
const edges=[
[[.007,-.014],[.020,-.010],[.019,.013],[.002,.021],[-.018,.011],[-.022,-.005],[-.010,-.021],[.007,-.014]],
[[.015,-.039],[.036,-.019],[.034,.029],[.021,.047]],
[[-.012,.043],[-.045,.015],[-.044,-.023],[-.027,-.040]]
];
const extension=[
[[.019,-.082],[.027,-.112],[.018,-.145],[.035,-.181]],
[[.083,-.024],[.119,-.031],[.141,-.015],[.182,-.026],[.210,-.043]],
[[.075,.062],[.093,.090],[.133,.105],[.169,.141]],
[[-.018,.090],[-.026,.129],[-.013,.158],[-.035,.201]],
[[-.087,.042],[-.116,.061],[-.144,.059],[-.190,.088]],
[[-.085,-.035],[-.114,-.055],[-.156,-.051],[-.198,-.079]],
[[-.032,-.063],[-.044,-.095],[-.067,-.119],[-.078,-.161]]
];
const secondary=[
[[.015,-.039],[.044,-.056],[.061,-.084],[.075,-.092]],
[[.061,-.014],[.079,.009],[.118,.025]],
[[.055,.035],[.051,.066],[.068,.097]],
[[-.012,.043],[-.040,.064],[-.049,.105]],
[[-.059,.034],[-.071,.004],[-.104,-.007]],
[[-.044,-.023],[-.057,-.048],[-.084,-.072]],
[[-.027,-.040],[-.012,-.067],[-.010,-.107]],
[[.027,-.112],[.071,-.098],[.119,-.031],[.112,.034],[.093,.090],[.036,.112],[-.026,.129],[-.089,.093],[-.116,.061],[-.114,-.055],[-.067,-.119]]
];
const third=[
[[.035,-.181],[.043,-.224],[.026,-.256]],
[[.210,-.043],[.243,-.063],[.275,-.050]],
[[.169,.141],[.191,.169],[.217,.184]],
[[-.035,.201],[-.050,.228],[-.040,.266]],
[[-.190,.088],[-.231,.107],[-.267,.098]],
[[-.198,-.079],[-.225,-.103],[-.254,-.112]],
[[-.078,-.161],[-.101,-.201],[-.112,-.229]],
[[.119,-.031],[.158,.021],[.192,.044]],
[[.036,.112],[.081,.145],[.100,.181]],
[[-.116,.061],[-.132,.111],[-.155,.133]]
];
export const paths=Object.freeze([
...primary.map((p,i)=>({id:'p'+i,p,stage:0,delay:0,duration:.052+i*.009,width:1.28-i*.045})),
...edges.map((p,i)=>({id:'e'+i,p,stage:0,delay:.018+i*.021,duration:.070,width:.65})),
...extension.map((p,i)=>({id:'x'+i,p,stage:1,delay:.008+i*.005,duration:.096+i*.009,width:1.10-i*.035})),
...secondary.map((p,i)=>({id:'s'+i,p,stage:1,delay:.048+i*.009,duration:.10,width:.75})),
...third.map((p,i)=>({id:'t'+i,p,stage:2,delay:.012+i*.008,duration:.13,width:.72}))
]);
const clamp=x=>Math.max(0,Math.min(1,x));
export function reveal(points,progress){
 const segments=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1]));
 let remain=segments.reduce((s,x)=>s+x,0)*clamp(progress);const out=[points[0]];
 for(let i=0;i<segments.length&&remain>0;i++){const l=segments[i],a=points[i],b=points[i+1];if(remain>=l){out.push(b);remain-=l}else{const f=remain/l;out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);break}}
 return out;
}
export function fractureAt(t){
 const stage=EVENTS.filter(e=>t>=e.time).length;
 const visible=paths.flatMap(p=>{const age=t-EVENTS[p.stage].time-p.delay;if(age<=0)return [];const points=reveal(p.p,age/p.duration);return points.length>1?[{...p,points}]:[]});
 return {stage,visible,center,core:stage===0?0:Math.min(1,(t-EVENTS[0].time)/.025+.15),hole:false};
}

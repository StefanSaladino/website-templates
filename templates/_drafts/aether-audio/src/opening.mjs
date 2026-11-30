import {installDissolution} from './dissolution.mjs?v=A06d';
import {installJourney} from './journey.mjs?v=A06d';
let queueJourney=()=>{};
const art=document.querySelector('.art'),fine=matchMedia('(pointer:fine)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');let x=0,y=0,tx=0,ty=0,frame=0;
function paint(){frame=0;x+=(tx-x)*.14;y+=(ty-y)*.14;if(Math.abs(tx-x)<.002)x=tx;if(Math.abs(ty-y)<.002)y=ty;art.style.setProperty('--x',(x*16).toFixed(2)+'px');art.style.setProperty('--y',(y*12).toFixed(2)+'px');art.style.setProperty('--r',(x*3).toFixed(2)+'deg');if(x!==tx||y!==ty)frame=requestAnimationFrame(paint);else art.removeAttribute('data-moving');queueJourney()}
function queue(){art.dataset.moving='';if(!frame)frame=requestAnimationFrame(paint)}
function reset(){cancelAnimationFrame(frame);frame=0;x=y=tx=ty=0;paint()}
art.addEventListener('pointermove',e=>{if(!fine.matches||reduced.matches||e.pointerType!=='mouse')return;const b=art.getBoundingClientRect();tx=Math.max(-1,Math.min(1,(e.clientX-b.left)/b.width*2-1));ty=Math.max(-1,Math.min(1,(e.clientY-b.top)/b.height*2-1));queue()},{passive:true});art.addEventListener('pointerleave',()=>{tx=ty=0;queue()});fine.addEventListener('change',reset);reduced.addEventListener('change',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});

queueJourney=installJourney();

installDissolution();

// A06 portrait parallax: only the closing image, no effect on particle time.
const portrait=document.querySelector('.listening-photo');let portraitFrame=0;
function paintPortrait(){portraitFrame=0;if(reduced.matches){portrait.style.removeProperty('--portrait-shift');return}const r=portrait.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const t=Math.max(-1,Math.min(1,(r.top+r.height/2-innerHeight/2)/(innerHeight+r.height)*2));portrait.style.setProperty('--portrait-shift',(t*3.5).toFixed(2)+'%')}
function queuePortrait(){if(!portraitFrame)portraitFrame=requestAnimationFrame(paintPortrait)}
addEventListener('scroll',queuePortrait,{passive:true});addEventListener('resize',queuePortrait,{passive:true});reduced.addEventListener('change',queuePortrait);queuePortrait();

// Entry light bridge follows geometry only; the autonomous particle timeline is untouched.
const formScene=document.querySelector('.form');const bridge=new MutationObserver(()=>{const p=Number(document.body.dataset.journeyProgress||0),v=String(Math.max(0,1-p));if(formScene.style.getPropertyValue('--entry-bridge')!==v)formScene.style.setProperty('--entry-bridge',v)});bridge.observe(document.body,{attributes:true,attributeFilter:['data-journey-progress']});formScene.style.setProperty('--entry-bridge',String(Math.max(0,1-Number(document.body.dataset.journeyProgress||0))));

import {installCampaign} from './campaign.mjs?v=A06c';
installCampaign();

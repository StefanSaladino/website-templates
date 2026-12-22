import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE='http://127.0.0.1:8080/templates/_drafts/boomer-automation/';
const out='boomer-visual-evidence';
mkdirSync(out,{recursive:true});
const baseline=process.argv.includes('--baseline');
const failures=[],report=[];
const sizes=[[1257,635,1.5],[1366,625,1],[1536,754,1.25],[1920,950,1],[1120,550,1],[960,600,1],[1440,900,1],[390,844,1],[320,568,1]];
const pages=['editorial','services','systems','portfolio','process','about','resources','contact','privacy','contact-brief','industry-benchmarks','guides/website-strategy-pricing','guides/google-ads-strategy-pricing','guides/social-media-advertising-pricing'];
const close=(a,b,t=2)=>Math.abs(a-b)<=t;
function verify(ok,label,data){if(!ok)failures.push({label,data});}

async function seek(page,q){
 await page.evaluate(q=>{const c=document.querySelector('.cinema'),s=getComputedStyle(c),a=parseFloat(s.getPropertyValue('--intro-run')),b=parseFloat(s.getPropertyValue('--project-run')),d=parseFloat(s.getPropertyValue('--bridge-run')),unit=(c.offsetHeight-c.querySelector('.cinema-stage').offsetHeight)/(a+4*b+d);scrollTo({top:unit*(q<=1?q*a:q<=5?a+(q-1)*b:a+4*b+(q-5)*d),behavior:'instant'})},q);
 await page.waitForFunction(q=>Math.abs(Number(document.querySelector('.cinema').dataset.phase)-q)<.008,q,{timeout:8000});
}
async function galleryGeometry(page){
 return page.evaluate(()=>{
  const header=document.querySelector('[data-site-header]').getBoundingClientRect(), work=document.querySelector('.work'),art=document.querySelector('.artwork[data-active=true]'),r=s=>{const b=(typeof s==='string'?document.querySelector(s):s).getBoundingClientRect();return{x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom}},title=document.querySelector('.gallery-head h2'),range=document.createRange();range.selectNodeContents(title);
  return {viewport:[innerWidth,innerHeight],header:header.bottom,title:r(title),titleLines:[...range.getClientRects()].map(b=>({top:b.top,bottom:b.bottom,left:b.left,right:b.right})),art:r(art.querySelector('.art-image-link')),caption:r(art.querySelector('.art-caption')),nav:r('.project-nav'),progress:r('.project-progress'),work:r(work),imageHref:art.querySelector('.art-image-link').getAttribute('href'),captionHref:art.querySelector('.art-caption a').getAttribute('href'),hit:art.querySelector('.art-image-link').contains(document.elementFromPoint(r(art.querySelector('.art-image-link')).x+r(art.querySelector('.art-image-link')).w/2,r(art.querySelector('.art-image-link')).y+r(art.querySelector('.art-image-link')).h/2))};
 });
}
function galleryFit(g,interactive=true){
 return g.title.y>=g.header+5 && g.titleLines.every(l=>l.top>=g.header+3&&l.right<=g.viewport[0]+1) && g.title.bottom+3<=g.art.y&&g.art.bottom+3<=g.caption.y&&g.caption.bottom<=g.nav.y+1&&g.progress.bottom<=g.viewport[1]-5&&g.nav.bottom<=g.progress.y+1&&close(g.art.w/g.art.h,1.6,.02)&&g.imageHref===g.captionHref&&(!interactive||g.hit);
}
// Test *rendered text* against its actual clipping ancestors. Normal page scrolling
// is not overflow: only non-scrollable clipping boxes can make text inaccessible.
async function clipping(page){
 return page.evaluate(()=>{
  const root=document.querySelector('main'),issues=[],seen=new Set(),walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  while(walk.nextNode()){
   const n=walk.currentNode,e=n.parentElement,txt=n.textContent.trim();if(!txt||!e||e.closest('svg,script,style,template,.visually-hidden,[aria-hidden=true],[inert],.sample-page,.frame-inner,.entry-works,.architecture,pre,code'))continue;
   const cs=getComputedStyle(e);if(cs.visibility!=='visible'||cs.display==='none'||parseFloat(cs.fontSize)<9)continue;
   let invisible=false;const clips=[];
   for(let p=e;p&&p!==root.parentElement;p=p.parentElement){
    const ps=getComputedStyle(p);if(ps.display==='none'||ps.visibility==='hidden'||Number(ps.opacity)<.85){invisible=true;break}
    if(/hidden|clip/.test(ps.overflowX)||/hidden|clip/.test(ps.overflowY)){const b=p.getBoundingClientRect();clips.push({p,b,x:/hidden|clip/.test(ps.overflowX),y:/hidden|clip/.test(ps.overflowY)})}
   }
   if(invisible)continue;
   const range=document.createRange();range.selectNodeContents(n);
   for(const r of range.getClientRects()){
    if(r.width<1||r.height<1||r.bottom<=0||r.top>=innerHeight)continue;
    for(const {p,b,x,y} of clips){
     // Small font-metric overhang is normal; full line or word cropping is not.
     if((x&&(r.left<b.left-4||r.right>b.right+4))||(y&&(r.top<b.top-4||r.bottom>b.bottom+4))){
      const key=txt.slice(0,100)+'|'+p.className;if(!seen.has(key)){seen.add(key);issues.push({text:txt.slice(0,100),clipping:String(p.className).slice(0,90),rect:[r.left,r.top,r.right,r.bottom],bounds:[b.left,b.top,b.right,b.bottom]});}
     }
    }
   }
  }
  return issues;
 });
}
async function bounded(page,selector,parts,label){
 const d=await page.evaluate(({selector,parts})=>{
  const stage=document.querySelector(selector),header=document.querySelector('[data-site-header]').getBoundingClientRect(),s=stage.getBoundingClientRect();
  return {stage:[s.top,s.bottom],header:header.bottom,vh:innerHeight,parts:parts.map(sel=>{const e=stage.querySelector(sel),r=e.getBoundingClientRect();return{sel,top:r.top,bottom:r.bottom,left:r.left,right:r.right}})};
 },{selector,parts});
 verify(d.parts.every(r=>r.top>=Math.max(d.stage[0],d.header)-1&&r.bottom<=Math.min(d.stage[1],d.vh)+1&&r.left>=-1&&r.right<=awaitWidth),label,d);
 return d;
}
let awaitWidth=0;
async function setUp(page,path){
 await page.goto(BASE+path+'.html'+(path==='editorial'?'#main':''),{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,0)});
 await page.waitForTimeout(120);
}
if(baseline){
 const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1257,height:635},deviceScaleFactor:1.5});await setUp(p,'editorial');await seek(p,1);
 const g=await galleryGeometry(p);await p.screenshot({path:out+'/baseline-1257-gallery.png',scale:'device'});writeFileSync(out+'/baseline.json',JSON.stringify(g,null,2));console.log('B24b baseline',JSON.stringify(g));
 // Reproduction may vary by OS font metrics; record exactly what browser renders.
 console.log('Old fit:',galleryFit(g));
 }finally{await b.close()}process.exit(0);
}
const engineFilter=process.argv.find(a=>a.startsWith('--engine='))?.split('=')[1];
const group=process.argv.find(a=>a.startsWith('--group='))?.split('=')[1];
const selectedSizes=sizes.filter(([w])=>!group||(group==='desktop'?[1257,1366,1920,1440].includes(w):![1257,1366,1920,1440].includes(w)));
for(const [engineName,engine] of [['chromium',chromium],['webkit',webkit]].filter(([name])=>!engineFilter||name===engineFilter)){
 const b=await engine.launch();try{
 for(const [width,height,dpr] of selectedSizes){
  awaitWidth=width;
  const page=await b.newPage({viewport:{width,height},deviceScaleFactor:dpr}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const prefix=engineName+'-'+width+'x'+height;
  const captures=width===1257||width===1920||width===1440||width===320;
  const image=async name=>{if(captures)await page.screenshot({path:out+'/'+prefix+'-'+name+'.png',scale:'css',animations:'allow'})};
  await setUp(page,'editorial');
  await bounded(page,'.hero',['.hero-copy','.hero h1','.hero-offer','.scroll-note'],prefix+' hero');
  if(width>700){
   const d=await page.evaluate(()=>{const lion=document.querySelector('.signature-emblem').getBoundingClientRect(),offer=document.querySelector('.hero-offer').getBoundingClientRect(),header=document.querySelector('[data-site-header]').getBoundingClientRect();return{lion:[lion.top,lion.bottom],offer:offer.top,header:header.bottom}});
   verify(d.lion[0]>=d.header+6&&d.lion[1]<=d.offer-4,prefix+' hero artwork / offer separation',d);
  }
  await image('home-hero');
  for(const q of [.43,.72,.86,1,1.8,2,2.8,3,3.8,4,4.8,5,5.42,5.85]){
   await seek(page,q);
   if(q>=.72&&q<=5){
    const g=await galleryGeometry(page);verify(galleryFit(g,q>=1&&Number.isInteger(q)),prefix+' gallery phase '+q,g);report.push({engineName,width,height,q,g});
   }
   if(q>=5.85)await bounded(page,'.build-bridge',['.bridge-copy','.bridge-copy h2','.bridge-description'],prefix+' bridge');
   if([.43,.86,1,2,3,4,5,5.85].includes(q))await image('home-phase-'+String(q).replace('.','_'));
  }
  verify(errors.length===0,prefix+' homepage runtime',errors.splice(0));
  // Resize live while the artwork is pinned; verifies fit is recalculated, not
  // just correct on a fresh page load. Then visit all interior pages.
  if(width===1257){await seek(page,1);await page.setViewportSize({width:1257,height:590});await page.waitForTimeout(180);await seek(page,1);verify(galleryFit(await galleryGeometry(page)),prefix+' live resized gallery');await page.setViewportSize({width,height});}
  for(const path of pages){
   if(path==='editorial')continue;
   await setUp(page,path);
   const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
   verify(!overflow,prefix+' '+path+' document width');
   // Scan every ordinary section at every scroll position at the screenshot's
   // effective CSS viewport. This finds clipping deep inside the document.
   if(width===1257||width===1366||width===320){
    const issues=await page.evaluate(()=>{const list=[];for(const e of document.querySelectorAll('main h1,main h2,main h3')){if(e.closest('[hidden],[aria-hidden=true],.sample-page,.architecture'))continue;const r=e.getBoundingClientRect();if(r.width<=0||getComputedStyle(e).visibility==='hidden')continue;const range=document.createRange();range.selectNodeContents(e);if([...range.getClientRects()].some(b=>b.left< -3||b.right>innerWidth+3))list.push(e.textContent.slice(0,80));}return list});
    verify(issues.length===0,prefix+' '+path+' headings across document',issues);
    const anchors=await page.evaluate(()=>[...document.querySelectorAll('main > section,main > article,main section[id],main article[id],main .documentary-chapter,main .process-stage,main .section-lead')].filter(e=>e.getClientRects().length&&!e.closest('[hidden]')).map(e=>({y:e.getBoundingClientRect().top+scrollY,id:(e.id||e.className||e.tagName).toString().replace(/[^a-z0-9_-]+/gi,'-').slice(0,48)})).sort((a,b)=>a.y-b.y));
    if(captures)await image(path.replaceAll('/','-')+'-top');
    const allStops=[...new Set(anchors.map(a=>Math.max(0,Math.round(a.y-85))))];
    if(width===1257&&engineName==='chromium') for(let y=0;y<await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight);y+=Math.floor(height*.72))allStops.push(y);
    const stops=[...new Set(allStops)].sort((a,b)=>a-b);
    for(let i=0;i<stops.length;i++){
     await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),stops[i]);await page.waitForTimeout(55);
     const issues=await clipping(page);verify(issues.length===0,prefix+' '+path+' clipping at '+stops[i],issues);
     if(captures&&allStops.slice(0,anchors.length).includes(stops[i]))await image(path.replaceAll('/','-')+'-stop-'+i);
    }
   }else if(captures){await image(path.replaceAll('/','-')+'-top')}
   if(path==='portfolio'&&await page.locator('html.gallery-motion').count()){
    for(const id of ['longonot','david','curbside','feds','sticazzi','calibre','oltre']){
     await page.locator('#exhibit-'+id).evaluate(e=>{const s=e.querySelector('.exhibit-stage'),top=parseFloat(getComputedStyle(s).top);scrollTo({top:scrollY+e.getBoundingClientRect().top-top+e.getBoundingClientRect().height-s.getBoundingClientRect().height-3,behavior:'instant'})});
     await page.waitForFunction(id=>Math.abs(parseFloat(document.getElementById('exhibit-'+id).style.getPropertyValue('--angle')))<3,id);
     const d=await bounded(page,'#exhibit-'+id+' .exhibit-stage',['.exhibit-ident','.exhibit-frame','.exhibit-plaque','.exhibit-plaque h2','.enter-link'],prefix+' exhibit '+id);
     verify(d.parts[1].bottom<=d.parts[2].top+1&&d.parts[0].bottom<=d.parts[1].top+1,prefix+' exhibit spacing '+id,d);
     await image('portfolio-'+id+'-settled');
    }
   }
   if(path==='about'&&await page.locator('html.documentary-motion').count()){
    for(const progress of [.05,.4,.96]){
     await page.locator('.convergence').evaluate((e,p)=>{const s=e.querySelector('.convergence-stage'),top=parseFloat(getComputedStyle(s).top);scrollTo({top:scrollY+e.getBoundingClientRect().top-top+(e.getBoundingClientRect().height-s.getBoundingClientRect().height)*p,behavior:'instant'})},progress);
     await page.waitForFunction(p=>Math.abs(Number(document.querySelector('.convergence').dataset.progress)-p)<.05,progress);
     const d=await bounded(page,'.convergence-stage',['.convergence-intro','.convergence-art','.convergence-foot'],prefix+' about convergence '+progress);
     verify(d.parts[0].bottom<=d.parts[1].top+1&&d.parts[1].bottom<=d.parts[2].top+1,prefix+' convergence spacing',d);
     if(progress===.96)await bounded(page,'.convergence-stage',['.convergence-identity','.convergence-identity img','.convergence-identity strong','.convergence-identity>span'],prefix+' identity');
     await image('about-convergence-'+progress);
    }
   }
   verify(errors.length===0,prefix+' '+path+' runtime',errors.splice(0));
  }
  console.log(prefix+' complete, total issues '+failures.length);await page.close();
 }
 }finally{await b.close()}
}
writeFileSync(out+'/geometry.json',JSON.stringify(report,null,2));
writeFileSync(out+'/issues.json',JSON.stringify(failures,null,2));
for(const item of failures.slice(0,35))console.error(JSON.stringify(item));
assert.equal(failures.length,0,'visual geometry issues (see evidence archive)');
console.log('PASS B24c actual viewport, text clipping, gallery and sticky-stage audit');

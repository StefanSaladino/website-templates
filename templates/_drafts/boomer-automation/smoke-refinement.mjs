import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const out='boomer-refinement-evidence',base='http://127.0.0.1:8080/templates/_drafts/boomer-automation/';
mkdirSync(out,{recursive:true});
const report=[];
const pages=['editorial','services','systems','portfolio','process','about','resources','contact','privacy'];
for(const [engineName,engine] of [['chromium',chromium],['webkit',webkit]]){
 const b=await engine.launch();try{
 for(const [width,height] of [[1440,900],[1280,720],[1024,768],[390,844],[320,568]]){
  const page=await b.newPage({viewport:{width,height}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const name of pages){
   await page.goto(base+name+'.html'+(name==='editorial'?'#main':''),{waitUntil:'domcontentloaded'});
   await page.evaluate(()=>{document.documentElement.style.scrollBehavior='auto';scrollTo(0,0)});
   await page.waitForTimeout(100);
   const data=await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,headings:[...document.querySelectorAll('main h1,main h2,main h3')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').flatMap(e=>{const r=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);return [...range.getClientRects()].some(b=>b.left< -2||b.right>innerWidth+2||b.left<r.left-6||b.right>r.right+6)?[e.textContent]:[]})}));
   report.push({engineName,name,width,height,...data});assert(data.width<=width+1,JSON.stringify(report.at(-1)));
   assert.deepEqual(data.headings,[],JSON.stringify(report.at(-1)));
   if(width===1440||width===1280){await page.screenshot({path:out+'/'+engineName+'-'+name+'-'+width+'-top.png'});if(name!=='editorial'){const sections=page.locator('main > section');for(let i=1;i<await sections.count();i++){await sections.nth(i).evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.waitForTimeout(80);await page.screenshot({path:out+'/'+engineName+'-'+name+'-'+width+'-section-'+i+'.png'})}}}
   if(name==='editorial'){
    for(let i=0;i<5;i++){await page.evaluate(i=>{const c=document.querySelector('.cinema'),s=getComputedStyle(c),a=parseFloat(s.getPropertyValue('--intro-run')),b=parseFloat(s.getPropertyValue('--project-run')),d=parseFloat(s.getPropertyValue('--bridge-run')),unit=(c.offsetHeight-c.querySelector('.cinema-stage').offsetHeight)/(a+4*b+d);scrollTo({top:unit*(a+i*b),behavior:'instant'})},i);
     await page.waitForFunction(i=>Math.abs(Number(document.querySelector('.cinema').dataset.phase)-(i+1))<.009,i,{timeout:8000});
     const g=await page.evaluate(()=>{const art=document.querySelector('.artwork[data-active=true]'),image=art.querySelector('.art-image-link'),caption=art.querySelector('.art-caption a');const r=e=>e.getBoundingClientRect();return{header:r(document.querySelector('[data-site-header]')).bottom,title:r(document.querySelector('.gallery-head')).top,imageBottom:r(image).bottom,captionTop:r(caption).top,controlsBottom:r(document.querySelector('.project-progress')).bottom,imageHref:image.getAttribute('href'),captionHref:caption.getAttribute('href'),imageHit:image.contains(document.elementFromPoint(r(image).x+r(image).width/2,r(image).y+r(image).height/2))}});
     assert(g.header<=g.title+1&&g.imageBottom<=g.captionTop+1&&g.controlsBottom<=height+1,JSON.stringify({width,height,g}));assert.equal(g.imageHref,g.captionHref);assert(g.imageHit,'image is not clickable');
     if(i===0||i===4)await page.screenshot({path:out+'/'+engineName+'-gallery-'+width+'-'+i+'.png'});
    }
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await page.waitForFunction(()=>{const d=document.querySelector('.cinema').dataset;return Number(d.phase)===0&&Number(d.targetPhase)===0});
    const before=await page.locator('.cinema').getAttribute('data-phase');await page.waitForTimeout(500);assert.equal(await page.locator('.cinema').getAttribute('data-phase'),before);
   }
   assert.deepEqual(errors,[],name+' '+width);errors.length=0;
  }await page.close()
 }
 }finally{await b.close()}
}
writeFileSync(out+'/layout-report.json',JSON.stringify(report,null,2));console.log('PASS B24b refinement');

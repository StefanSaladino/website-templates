import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,readFileSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
const base='http://127.0.0.1:8080/templates/_drafts/boomer-automation/editorial.html';
const dir='templates/_drafts/boomer-automation',out='boomer-editorial-evidence';
mkdirSync(out,{recursive:true});
const report={assets:[],viewports:[],notes:['Local browser checks only; no live device or network performance claim.']};
const manifest=JSON.parse(readFileSync(path.join(dir,'media/sources.json'),'utf8'));
const assets=['brand-mark.png','favicon.ico','opening-lion.svg','longonot-clean.webp','david-clean.webp','sticazzi.webp','calibre.webp','oltre.webp'];
for(const file of assets){const p=path.join(dir,'media',file),bytes=statSync(p).size,sha=createHash('sha256').update(readFileSync(p)).digest('hex');const src=manifest.assets.find(x=>x.file===file);assert(src,'missing provenance '+file);if(src.sha256)assert.equal(sha,src.sha256,'asset SHA mismatch '+file);assert(bytes>0);report.assets.push({file,bytes,sha256:sha});}
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch();
 try{
 for(const [width,height] of [[768,1024],[844,390],[320,568]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
  const errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith('http://127.0.0.1:8080/')&&r.status()>=400)failed.push(r.url())});
  await page.goto(base+'#main');await page.locator('#motion-control').waitFor();
  assert.equal(await page.locator('html.cinema-active').count(),0);
  assert.equal(await page.locator('.artwork:visible').count(),5);
  assert.equal(await page.locator('.service-chapter:visible').count(),3);
  assert(await page.locator('#about h2').isVisible());
  const structure=await page.evaluate(()=>({width:document.documentElement.scrollWidth,viewport:innerWidth,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,duplicateIds:[...document.querySelectorAll('[id]')].map(e=>e.id).filter((id,i,a)=>a.indexOf(id)!==i),broken:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.hash).filter(h=>!document.getElementById(h.slice(1))),unnamed:[...document.querySelectorAll('a,button')].filter(e=>!e.hidden&&!e.textContent.trim()&&!e.getAttribute('aria-label')).length}));
  assert(structure.width<=width+1,JSON.stringify(structure));assert.equal(structure.h1,1);assert.equal(structure.main,1);assert.deepEqual(structure.duplicateIds,[]);assert.deepEqual(structure.broken,[]);assert.equal(structure.unnamed,0);
  for(const img of await page.locator('main img').all()){await img.evaluate(async e=>{e.loading='eager';await e.decode()});assert(await img.evaluate(e=>e.naturalWidth>0));}
  const names=await page.locator('.art-caption a').evaluateAll(es=>es.map(e=>e.getAttribute('aria-label')));assert.equal(new Set(names).size,5);assert(names.every(Boolean));
  for(const a of await page.locator('a[href^="../../"]').all()){const url=await a.evaluate(e=>e.href);const res=await page.request.get(url);assert(res.ok(),'broken local portfolio link '+url);}
  await page.locator('.skip').focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>document.activeElement.id),'main','skip link focuses main');
  await page.locator('#about').evaluate(e=>e.scrollIntoView({block:'start',behavior:'instant'}));await page.screenshot({path:out+'/'+name+'-b14-'+width+'x'+height+'-about.png'});
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);report.viewports.push({engine:name,width,height,mode:'reduced-motion',structure,pass:true});
  await page.close();
 }
 // Explicit opt-out with normal device settings must preserve content and be reversible.
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'no-preference'});
 await page.goto(base+'#main');await page.locator('html.cinema-active').waitFor({state:'attached'});
 const control=page.locator('#motion-control');await control.click();assert.equal(await control.getAttribute('aria-pressed'),'true');assert.equal(await page.locator('html.cinema-active').count(),0);assert.equal(await page.locator('.artwork:visible').count(),5);assert.equal(await page.locator('.service-chapter:visible').count(),3);assert(await page.locator('#about h2').isVisible());
 await page.reload();assert.equal(await control.getAttribute('aria-pressed'),'true');await control.click();assert.equal(await control.getAttribute('aria-pressed'),'false');assert.equal(await page.locator('html.cinema-active').count(),1);
 await page.close();report.viewports.push({engine:name,width:390,height:844,mode:'explicit-motion-preference',pass:true});
 }finally{await browser.close();}
}
writeFileSync(out+'/b14-audit.json',JSON.stringify(report,null,2));console.log('PASS B14 extended checks');

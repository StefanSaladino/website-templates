import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url),axePath=require.resolve('axe-core/axe.min.js');
const dir='templates/_drafts/dimora/',url='http://127.0.0.1:8080/'+dir;
mkdirSync(dir+'evidence',{recursive:true});
const report=[];
const ids=['approach','exterior','porch','interior','living','hearth'];
async function checkAxe(page,label){
 await page.addScriptTag({path:axePath});
 const result=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});return {violations:r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)})),incomplete:r.incomplete.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),passes:r.passes.length};});
 report.push({label,...result});writeFileSync(dir+'evidence/d12-accessibility.json',JSON.stringify(report,null,2));
 assert.equal(result.violations.length,0,label+': '+JSON.stringify(result.violations));
}
for(const [engine,name] of [[chromium,'chromium'],[webkit,'webkit']]){
 const b=await engine.launch();try{
  for(const [width,height] of [[1440,900],[390,844],[320,568],[844,390]]){
   const p=await b.newPage({viewport:{width,height},reducedMotion:'reduce'});
   const errors=[],external=[],failed=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:8080/'))external.push(r.url());});p.on('response',r=>{if(r.status()>=400)failed.push([r.status(),r.url()]);});
   for(const id of ids){
    await p.goto(url+'#'+id);await p.waitForFunction(id=>{const v=document.querySelector('#visual');return v.dataset.ready==='true'&&v.dataset.busy==='false'&&v.dataset.view===id&&document.querySelector('.frame.is-current').naturalWidth>0;},id);
    assert.equal(await p.locator('.frame.is-current').getAttribute('src'),'photos/'+id+'.webp');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert(await p.locator('#inspect-photo').isEnabled());
    await p.screenshot({path:dir+'evidence/d12-'+name+'-'+width+'-'+id+'.png'});
    if(width===390||width===1440)await checkAxe(p,name+' '+width+' '+id);
    await p.locator('#overview').click();
    assert(await p.evaluate(()=>['.masthead','.skip','.site-footer','.view-caption','#controls','#visual'].every(s=>document.querySelector(s).inert)));
    assert.equal(await p.locator('#index-list [aria-current=true]').getAttribute('data-view'),id);
    if(id==='approach'&&width===390)await checkAxe(p,name+' mobile index');
    await p.keyboard.press('Escape');assert(await p.evaluate(()=>!document.querySelector('.site-footer').inert&&document.activeElement.id==='overview'));
    if(id==='approach'&&width===390){
     await p.locator('#inspect-photo').click();await p.waitForFunction(()=>document.querySelector('#detail-stage').dataset.ready==='true');await checkAxe(p,name+' mobile detail');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('#photo-detail').open);
    }
   }
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);assert.deepEqual(failed,[]);
   console.log('PASS D12 all six views, local-only requests, responsive layout, index isolation',name,width,height);await p.close();
  }
 }finally{await b.close();}
}

import { chromium, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
const base='http://127.0.0.1:8080/templates/_drafts/boomer-automation/boomer-os/';
const axe=await readFile(new URL('./node_modules/axe-core/axe.min.js',import.meta.url),'utf8');
const pages=['index.html','privacy.html','terms.html'];
let count=0;
await mkdir('boomer-os-evidence',{recursive:true});
for(const [engine,type] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await type.launch();
 try{
  for(const [width,height] of [[320,640],[390,844],[768,1024],[1440,900]]){
   for(const file of pages){
    const page=await browser.newPage({viewport:{width,height}});
    const external=[],errors=[];
    page.on('request',r=>{if(!r.url().startsWith(base)) external.push(r.url())});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400) errors.push(r.status()+' '+r.url())});
    assert.equal((await page.goto(base+file)).status(),200);
    await page.waitForLoadState('networkidle');
    assert.equal(await page.locator('h1').count(),1);
    assert.ok(await page.locator('h1').isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),engine+' '+width+' '+file+' horizontal overflow');
    assert.ok(await page.locator('img').evaluateAll(els=>els.every(e=>e.complete&&e.naturalWidth>0)));
    assert.equal(await page.locator('script,form,iframe').count(),0);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(()=>document.activeElement.className),'skip');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>document.activeElement.id),'main');
    await page.addScriptTag({content:axe});
    const violations=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})));
    assert.deepEqual(violations,[],engine+' '+width+' '+file);
    if(width===390||width===1440) await page.screenshot({path:'boomer-os-evidence/'+engine+'-'+width+'-'+file.replace('.html','.png'),fullPage:true});
    for(const nav of ['Overview','Privacy policy','Terms of service']){
      await page.getByRole('navigation',{name:'Product information'}).getByRole('link',{name:nav,exact:true}).click();
      assert.ok(page.url().endsWith('/'+pages[['Overview','Privacy policy','Terms of service'].indexOf(nav)]));
    }
    assert.deepEqual(external,[]);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('PASS',engine,width,file);
    count++;
   }
  }
 }finally{await browser.close()}
}
console.log('PASS', count,'viewport/page checks and navigation, keyboard, image, no external requests, axe WCAG tag checks');

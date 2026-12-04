import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const out='sticazzi-tablet-evidence';mkdirSync(out,{recursive:true});
const base='http://127.0.0.1:8080/templates/sticazzi-coffee/';
for(const [name,engine] of [['chromium',chromium],['webkit',webkit]]){
 const browser=await engine.launch();
 try{
  for(const lang of ['index.html','it.html'])for(const [w,h] of [[768,1024],[820,1180],[834,1194],[1024,1366],[1280,800],[1024,768],[390,844]]){
   const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+lang);await page.locator('.art .product').evaluateAll(async imgs=>Promise.all(imgs.map(i=>i.decode())));
   const g=await page.evaluate(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}};const art=document.querySelector('.art'),p=art.querySelector('.pouch'),c=art.querySelector('.cup');return {art:rect(art),p:rect(p),c:rect(c),hero:rect(document.querySelector('.hero')),pNatural:p.naturalWidth/p.naturalHeight,cNatural:c.naturalWidth/c.naturalHeight,pLayout:p.offsetWidth/p.offsetHeight,cLayout:c.offsetWidth/c.offsetHeight,width:document.documentElement.scrollWidth,portrait:matchMedia('(min-width:761px) and (max-width:1100px) and (orientation:portrait)').matches}});
   assert(g.width<=w+1,JSON.stringify(g));assert(Math.abs(g.pNatural-g.pLayout)<.02);assert(Math.abs(g.cNatural-g.cLayout)<.02);
   if(g.portrait){
    const xOverlap=Math.min(g.p.right,g.c.right)-Math.max(g.p.left,g.c.left),yOverlap=Math.min(g.p.bottom,g.c.bottom)-Math.max(g.p.top,g.c.top);
    assert(Math.abs(g.art.width/g.art.height-1.05)<.02,'stage proportional to width '+JSON.stringify(g));
    assert(xOverlap>g.art.width*.06&&yOverlap>g.c.height*.35,'products must overlap substantially '+JSON.stringify(g));
    assert((g.p.left+g.p.right)/2>(g.c.left+g.c.right)/2,'bag remains to the right of cup');
    assert(g.p.top>=g.hero.top&&g.c.bottom<=g.hero.bottom&&g.p.right<=w+1&&g.c.left>=0,'products within hero');
   }
   assert.deepEqual(errors,[]);
   await page.screenshot({path:out+'/'+name+'-'+lang.replace('.html','')+'-'+w+'x'+h+'.png'});
   await page.close();
  }
 }finally{await browser.close()}
}
console.log('PASS STICAZZI tablet composition');
